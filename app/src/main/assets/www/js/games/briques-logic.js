// Casse-briques à deux : un mur au milieu, une raquette de chaque côté. Sans affichage.
import { clamp } from '../engine.js';

export const COLS = 8, ROWS = 6, R = 8, EDGE = 78, GAP = 32, PADDLE = 14, FALL = 150;
const START = 320, MAX = 560, LIMIT = 80, AGAIN = 0.9, WIDE = 10, MISS = 3, AHEAD = 5;

export class Wall {
  /** child[p] : grande raquette, balles plus lentes vers lui, et des points d'avance. mats[p] : hauteur de son tapis. */
  constructor(w, h, child, rnd, { x = 40, bw = 40, bh = 20, mats = [0, 0] } = {}) {
    Object.assign(this, { w, h, child, rnd, x, bw, bh, mats, time: 0 });
    this.top = h / 2 - (ROWS * bh) / 2;
    this.bricks = Array(COLS * ROWS).fill(1); // 1 simple, 2 avec bonus, 0 cassée
    // Bonus placés à l'identique pour les deux joueurs.
    for (let k = 0; k < 4; k++) {
      const i = Math.floor(rnd() * (COLS * ROWS) / 2);
      this.bricks[i] = this.bricks[COLS * ROWS - 1 - i] = 2;
    }
    this.pads = [0, 1].map(p => ({ x: w / 2, wide: 0, n: child[p] && !child[1 - p] ? AHEAD : 0 }));
    this.balls = [0, 1].map(p => ({ p, on: p, wait: 0.5 }));
    this.gifts = [];
  }
  half(p) { return (this.child[p] ? 62 : 40) * (this.pads[p].wide > 0 ? 1.45 : 1); }
  padY(p) { const e = this.mats[p] ? this.mats[p] + GAP : EDGE; return p ? e : this.h - e; }
  move(p, x) { this.pads[p].x = clamp(x, this.half(p), this.w - this.half(p)); }
  rect(i) { return { x: this.x + (i % COLS) * this.bw, y: this.top + Math.floor(i / COLS) * this.bh }; }

  /** Renvoie les événements : { type: 'brick' | 'pad' | 'wall' | 'lost' | 'gift', p, x, y }. */
  tick(dt) {
    const out = [];
    this.time += dt;
    for (const p of [0, 1]) { this.pads[p].wide -= dt; this.move(p, this.pads[p].x); }
    for (const b of this.balls) this.fly(b, dt, out);
    this.balls = this.balls.filter(b => !b.gone);
    for (const k of this.gifts) {
      const before = k.y, line = this.padY(k.p);
      k.y += (k.p ? -1 : 1) * FALL * dt;
      if ((before - line) * (k.y - line) <= 0 && Math.abs(k.x - this.pads[k.p].x) < this.half(k.p) + 12) {
        k.gone = true;
        out.push({ type: 'gift', p: k.p, x: k.x, y: k.y, kind: k.kind });
        if (k.kind === 'wide') this.pads[k.p].wide = WIDE;
        else this.balls.push({ p: k.p, on: k.p, wait: 0.2, extra: true });
      }
      if (k.y < this.mats[1] - 20 || k.y > this.h - this.mats[0] + 20) k.gone = true;
    }
    this.gifts = this.gifts.filter(k => !k.gone);
    return out;
  }
  fly(b, dt, out) {
    if (b.on !== null) {
      // Posée sur la raquette, puis elle part toute seule vers le mur.
      const p = b.on;
      b.x = this.pads[p].x; b.y = this.padY(p) + (p ? 1 : -1) * (PADDLE / 2 + R);
      if ((b.wait -= dt) > 0) return;
      const a = (this.rnd() - 0.5) * 1.1;
      Object.assign(b, { on: null, p, speed: START, dx: Math.sin(a), dy: Math.cos(a) * (p ? 1 : -1) });
    }
    const to = b.dy > 0 ? 0 : 1, mine = to ? b.y < this.top - R : b.y > this.h - this.top + R;
    const v = b.speed * (mine && this.child[to] ? 0.66 : 1) * dt, before = b.y;
    b.x += b.dx * v;
    if (b.x < R || b.x > this.w - R) { b.dx = -b.dx; b.x = clamp(b.x, R, this.w - R); out.push({ type: 'wall' }); }
    this.crash(b, 'dx', out);
    b.y += b.dy * v;
    this.crash(b, 'dy', out);

    const line = this.padY(to) + (to ? 1 : -1) * (PADDLE / 2 + R), pad = this.pads[to];
    const crossed = to ? before >= line && b.y < line : before <= line && b.y > line;
    if (crossed && Math.abs(b.x - pad.x) <= this.half(to) + R) {
      const a = clamp((b.x - pad.x) / this.half(to), -1, 1) * 1.05;
      Object.assign(b, { p: to, y: line, dx: Math.sin(a), dy: Math.cos(a) * (to ? 1 : -1), speed: Math.min(MAX, b.speed * 1.035) });
      out.push({ type: 'pad', p: to, x: b.x, y: b.y });
    }
    if (b.y < this.mats[1] - R || b.y > this.h - this.mats[0] + R) {
      this.pads[1 - to].n += MISS;
      out.push({ type: 'lost', p: to });
      if (b.extra) b.gone = true; else Object.assign(b, { on: to, p: to, wait: AGAIN });
    }
  }
  /** Brique touchée après un déplacement sur un axe : elle casse et la balle repart. */
  crash(b, axis, out) {
    if (Math.abs(b.y - this.h / 2) > this.h / 2 - this.top + R) return;
    let hit = false;
    const back = Math.sign(b[axis]);
    for (let i = 0; i < this.bricks.length; i++) {
      if (!this.bricks[i]) continue;
      const k = this.rect(i), nx = clamp(b.x, k.x, k.x + this.bw), ny = clamp(b.y, k.y, k.y + this.bh);
      if ((b.x - nx) ** 2 + (b.y - ny) ** 2 >= R * R) continue;
      hit = true;
      const x = k.x + this.bw / 2, y = k.y + this.bh / 2;
      if (this.bricks[i] === 2) this.gifts.push({ x, y, p: b.p, kind: this.rnd() < 0.5 ? 'wide' : 'ball' });
      this.bricks[i] = 0;
      this.pads[b.p].n++;
      out.push({ type: 'brick', p: b.p, x, y });
    }
    if (hit) b[axis] = -back * Math.abs(b[axis]);
  }
  /** Fini quand le mur est tombé : 0, 1, null (égalité) ou undefined. */
  winner() {
    if (this.bricks.some(Boolean) && this.time < LIMIT) return undefined;
    const d = this.pads[0].n - this.pads[1].n;
    return d === 0 ? null : d > 0 ? 0 : 1;
  }
}
