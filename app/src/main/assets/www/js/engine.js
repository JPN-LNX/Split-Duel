// Moteur commun : boucle à pas fixe, tactile multipoint, manches, score et effets.
// Un jeu ne s'occupe que de ses règles (voir docs/AJOUTER_UN_JEU.md).

import { COLORS, FONT } from './theme.js';
import { t } from './lang.js';

export const W = 400;
export { COLORS, FONT };
const STEP = 1 / 120;
const BANNER = 1.3;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Générateur pseudo-aléatoire : même graine, même suite pour les deux joueurs. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ARABIC = /[\u0600-\u06ff]/; // les calculs et les scores restent de gauche à droite

export class Match {
  /** stage : numéro du niveau, pour un jeu en solo (def.alone).
   *  @param {{canvas:HTMLCanvasElement, game:object, levels:string[], audio:object, bot?:string, pilot?:Function, onEnd:Function}} o
   *  bot : niveau du téléphone (easy, medium, hard), qui joue alors à la place du joueur 1. */
  constructor({ canvas, game, levels, audio, bot = null, pilot = null, stage = 0, onEnd }) {
    Object.assign(this, { canvas, def: game, levels, audio, bot, onEnd, stage });
    this.seats = bot || game.alone ? [0] : [0, 1]; // joueurs à qui l'on écrit
    this.g = canvas.getContext('2d');
    this.scores = [0, 0];
    this.round = 0;
    this.pointers = new Map();
    this.particles = [];
    this.paused = false;
    this.w = W;
    this.measure();
    this.h = clamp((W * this.cssH) / this.cssW, 640, 900);
    this.measure();
    this.game = game.create(this);
    this.pilot = pilot?.(this, this.game) ?? null; // le téléphone aux jeux d'action (bots.js)
    this.beginRound(game.alone ? 1 : 3);

    this.listeners = [
      ['pointerdown', e => this.onDown(e)],
      ['pointermove', e => this.onMove(e)],
      ['pointerup', e => this.onUp(e)],
      ['pointercancel', e => this.onUp(e)],
    ];
    for (const [t, f] of this.listeners) canvas.addEventListener(t, f);
    this.onResize = () => this.measure();
    addEventListener('resize', this.onResize);
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
  }

  isChild(p) { return this.levels[p] === 'child'; }

  measure() {
    const r = this.canvas.getBoundingClientRect();
    this.cssW = r.width || 400;
    this.cssH = r.height || 800;
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(this.cssW * dpr);
    this.canvas.height = Math.round(this.cssH * dpr);
    if (this.h) {
      this.scale = Math.min(this.cssW / W, this.cssH / this.h);
      this.ox = (this.cssW - W * this.scale) / 2;
      this.oy = (this.cssH - this.h * this.scale) / 2;
      this.dpr = dpr;
    }
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    for (const [t, f] of this.listeners) this.canvas.removeEventListener(t, f);
    removeEventListener('resize', this.onResize);
  }

  // --- Tactile : un doigt appartient au joueur dans la moitié duquel il s'est posé.
  point2d(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - this.ox) / this.scale, y: (e.clientY - r.top - this.oy) / this.scale, id: e.pointerId };
  }
  onDown(e) {
    e.preventDefault();
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* doigt déjà levé */ }
    const pt = this.point2d(e);
    pt.player = this.bot || this.def.alone || pt.y > this.h / 2 ? 0 : 1; // seul, tout l'écran est à toi
    this.pointers.set(pt.id, pt);
    if (this.phase === 'play' && !this.paused) this.game.down?.(pt.player, pt);
  }
  onMove(e) {
    const old = this.pointers.get(e.pointerId);
    if (!old) {
      // Doigt resté posé pendant une pause : il reprend la main.
      if (this.def.holdOnStart && e.buttons && !this.paused) this.onDown(e);
      return;
    }
    const pt = { ...this.point2d(e), player: old.player };
    this.pointers.set(pt.id, pt);
    if (!this.paused) this.game.move?.(pt.player, pt);
  }
  onUp(e) {
    const pt = this.pointers.get(e.pointerId);
    if (!pt) return;
    this.pointers.delete(e.pointerId);
    this.game.up?.(pt.player, pt);
  }
  releaseAll() {
    for (const pt of this.pointers.values()) this.game.up?.(pt.player, pt);
    this.pointers.clear();
  }

  // --- Manches
  beginRound(seconds) {
    this.pilot?.reset();
    this.game.start(this.round);
    this.phase = 'countdown';
    this.timer = seconds;
    this.lastBeep = null;
  }

  /** Le joueur p gagne la manche. p = null : égalité, on rejoue. */
  win(p, text = 'Point !') {
    if (this.phase !== 'play') return;
    this.phase = 'banner';
    this.timer = BANNER;
    this.winner = p;
    this.bannerText = p === null && !this.def.alone ? 'Égalité !' : text;
    if (p !== null) {
      this.scores[p]++;
      this.sfx('point');
      this.buzz(60);
    }
  }

  sfx(name) { this.audio.play(name); }
  buzz(ms) { if (!this.quiet) this.audio.buzz(ms); }

  burst(x, y, color, n = 14, speed = 220) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.5, color, r: 3 + Math.random() * 4 });
    }
  }

  step(dt) {
    for (const q of this.particles) { q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; }
    this.particles = this.particles.filter(q => q.t > 0);
    if (this.phase === 'play') {
      this.quiet = true; // les gestes du téléphone ne font pas vibrer
      this.pilot?.step(dt);
      this.quiet = false;
      return this.phase === 'play' && this.game.update(dt);
    }
    this.timer -= dt;
    if (this.phase === 'countdown') {
      const n = Math.ceil(this.timer);
      if (n !== this.lastBeep) { this.lastBeep = n; this.sfx(n > 0 ? 'tick' : 'go'); }
      if (this.timer <= 0) {
        this.phase = 'play';
        if (this.def.holdOnStart) for (const pt of this.pointers.values()) this.game.down?.(pt.player, pt);
      }
    } else if (this.phase === 'banner' && this.timer <= 0) {
      if (this.def.alone) {
        this.phase = 'over';
        this.onEnd(this.winner, this.report);
      } else if (Math.max(...this.scores) >= this.def.target) {
        this.phase = 'over';
        this.onEnd(this.scores[0] > this.scores[1] ? 0 : 1, [...this.scores]);
      } else {
        this.round++;
        this.beginRound(1);
      }
    }
  }

  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min((now - (this.last ?? now)) / 1000, 0.1);
    this.last = now;
    if (!this.paused && this.phase !== 'over') {
      this.acc = (this.acc ?? 0) + dt;
      while (this.acc >= STEP) { this.step(STEP); this.acc -= STEP; }
    }
    this.draw();
  }

  // --- Dessin
  /** Dessine dans le repère du joueur p : x de gauche à droite, y du milieu de l'écran vers lui. */
  side(p, fn) {
    const g = this.g;
    g.save();
    g.translate(p ? W : 0, this.h / 2);
    if (p) g.rotate(Math.PI);
    this.facing = p;
    fn(g);
    this.facing = 0;
    g.restore();
  }
  toSide(p, pt) {
    return p ? { x: W - pt.x, y: this.h / 2 - pt.y } : { x: pt.x, y: pt.y - this.h / 2 };
  }

  text(s, x, y, size, color, align = 'center') {
    const g = this.g;
    g.font = `800 ${size}px ${FONT}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = color;
    s = t(s);
    g.direction = ARABIC.test(s) ? 'rtl' : 'ltr';
    if (align === 'center') this.squeeze(s, size, 2 * Math.min(x, W - x) - 4);
    // Le côté du téléphone s'écrit à l'endroit : personne n'est assis en face.
    if (this.bot && this.facing === 1) {
      if (align !== 'center') g.textAlign = align === 'left' ? 'right' : 'left';
      g.save(); g.translate(x, y); g.rotate(Math.PI); g.fillText(s, 0, 0); g.restore();
    } else g.fillText(s, x, y);
  }

  field() {
    const { g, h } = this;
    g.fillStyle = COLORS.bg[1]; g.fillRect(0, 0, W, h / 2);
    g.fillStyle = COLORS.bg[0]; g.fillRect(0, h / 2, W, h / 2);
    g.fillStyle = COLORS.board2; g.fillRect(0, h / 2 - 1.5, W, 3);
  }

  draw() {
    const { g, scale, dpr } = this;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = COLORS.bg[0];
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(scale * dpr, 0, 0, scale * dpr, this.ox * dpr, this.oy * dpr);
    g.save();
    g.beginPath(); g.rect(0, 0, W, this.h); g.clip();
    if (!this.def.alone) this.field(); // un jeu en solo peint son propre décor
    this.game.draw(g);
    for (const q of this.particles) {
      g.globalAlpha = q.t * 2;
      g.fillStyle = q.color;
      g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    const scoreY = this.def.scoreY ?? 24, scoreInk = this.def.scoreInverted ? COLORS.bg : COLORS.fg;
    // Seul contre le téléphone, tout s'écrit dans le même sens.
    if (this.bot) this.text(String(this.scores[1]), W - 22, this.h / 2 - scoreY, 32, scoreInk[1]);
    for (const p of this.seats) this.side(p, () => {
      if (!this.def.alone) this.text(String(this.scores[p]), p ? 22 : W - 22, scoreY, 32, scoreInk[p]);
      if (this.phase === 'countdown') {
        const s = this.timer > 0 ? String(Math.ceil(this.timer)) : '';
        this.label(p, this.round && this.timer <= 1 ? 'Prêt ?' : s, 90);
      } else if (this.phase === 'banner') {
        if (this.winner === null || this.winner === p) this.label(p, this.bannerText, 54);
        else if (this.bot) this.label(p, 'Perdu !', 54);
      }
    });
    g.restore();
  }

  /** Rétrécit un texte trop long pour la place : les langues n'ont pas toutes la même longueur. */
  squeeze(s, size, room) {
    if (s.length < 4) return;
    const wide = this.g.measureText(s).width;
    if (wide > room) this.g.font = `800 ${(size * room) / wide}px ${FONT}`;
  }

  label(p, s, size) {
    const g = this.g, y = this.h / 4;
    s = t(s);
    g.direction = ARABIC.test(s) ? 'rtl' : 'ltr';
    g.font = `800 ${size}px ${FONT}`;
    this.squeeze(s, size, W - 24);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = COLORS.bg[p];
    g.strokeText(s, W / 2, y);
    g.fillStyle = COLORS.fg[p];
    g.fillText(s, W / 2, y);
  }
}

/**
 * La balle b (rayon r) touche-t-elle la raquette ? way : 1 pour une raquette en bas, -1 en haut.
 * pad : { x, was, half, y, thick } ; was est sa place au pas d'avant. Entre deux images le doigt peut faire un grand saut :
 * toute la zone balayée compte, et les côtés aussi. Si oui, la balle est posée contre la raquette, jamais dedans.
 */
export function onPaddle(b, r, { x, was = x, half, y, thick }, way) {
  if (b.dy * way <= 0 || (b.y - y) * way >= thick / 2) return false;
  const nx = clamp(b.x, Math.min(x, was) - half, Math.max(x, was) + half), ny = clamp(b.y, y - thick / 2, y + thick / 2);
  if ((b.x - nx) ** 2 + (b.y - ny) ** 2 > (r + 1.5) ** 2) return false;
  const beside = Math.abs(b.x - x) - half;
  if ((b.y - y) * way > -thick / 2 && beside > 0) b.x = x + Math.sign(b.x - x) * (half + r);
  else b.y = y - way * (thick / 2 + r);
  return true;
}

/** Hauteur du tapis du joueur p : la bande, à son bord de l'écran, où il glisse le doigt sans cacher sa raquette. 0 pour le téléphone. */
export const matOf = (m, p) => (m.seats?.includes(p) === false ? 0 : clamp(m.h * 0.105, 64, 92));
/** Dessine le tapis, avec un repère sous la raquette. x : dans le repère du joueur. */
export function drawMat(g, m, p, x) {
  const size = matOf(m, p);
  if (size) m.side(p, () => {
    const y = m.h / 2 - size, mid = y + size / 2 - 3;
    rounded(g, 8, y, W - 16, size - 8, 20, COLORS.board2);
    rounded(g, 12, y + 4, W - 24, size - 16, 16, COLORS.board);
    for (let k = 0; k < 13; k++) { g.fillStyle = COLORS.board2; g.beginPath(); g.arc(38 + k * 27, mid, 3, 0, 7); g.fill(); }
    g.globalAlpha = 0.28; g.fillStyle = COLORS.fg[p];
    g.beginPath(); g.arc(clamp(x, 34, W - 34), mid, 20, 0, 7); g.fill();
    g.globalAlpha = 1;
  });
}

/** Forme légèrement en relief : deux ombres décalées, bien moins coûteuses qu'un flou. */
function raised(g, shape, size, color) {
  if (size >= 9) {
    g.fillStyle = COLORS.shade;
    for (const dy of [2, 4]) { g.translate(0, dy); g.fill(shape); g.translate(0, -dy); }
  }
  g.fillStyle = color;
  g.fill(shape);
}
export function rounded(g, x, y, w, h, r, color) {
  const shape = new Path2D();
  shape.roundRect(x, y, w, h, r);
  raised(g, shape, Math.min(w, h), color);
}
/** Balle : sans relief, car son ombre semblerait entrer dans la raquette. */
export function ballAt(g, x, y, r, color, core) {
  g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  if (core) { g.fillStyle = core; g.beginPath(); g.arc(x, y, r - 1.8, 0, 7); g.fill(); }
}
export function disc(g, x, y, r, color) {
  const shape = new Path2D();
  shape.arc(x, y, r, 0, Math.PI * 2);
  raised(g, shape, r * 2, color);
}
