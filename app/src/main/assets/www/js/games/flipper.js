import { W, COLORS, disc, rounded } from '../engine.js';

const R = 10, THICK = 8, PIVOT = 100, REST = 0.45, UP = -0.5, SWING = 15, PULL = 170, MAX = 760;
const BUMPS = [[W / 2, 0, 27], [92, -74, 20], [W - 92, 74, 20], [W - 92, -96, 16], [92, 96, 16]];

export default {
  id: 'flipper', name: 'Flipper', target: 5, holdOnStart: true,
  rules: 'Touche à gauche ou à droite pour lever tes battes. Envoie la bille derrière celles de l’autre. 5 points gagnants.',
  childHelp: 'Enfant : de longues battes, une bille plus lente, et un filet qui la rattrape une fois par point.',
  icon: (f, b, a) => `<circle cx="-24" cy="-26" r="19" fill="${f}"/><circle cx="-24" cy="-26" r="9" fill="${b}"/><circle cx="26" cy="-34" r="15" fill="${f}"/><circle cx="26" cy="-34" r="6.5" fill="${b}"/><circle cx="6" cy="8" r="10" fill="${a}"/><g stroke="${f}" stroke-width="13" stroke-linecap="round"><path d="M-48 30L-14 48"/><path d="M48 30L16 20"/></g><circle cx="-48" cy="30" r="3.5" fill="${b}"/><circle cx="48" cy="30" r="3.5" fill="${b}"/>`,
  create(m) {
    const mid = m.h / 2, line = mid - 62, slope = mid - 118;
    const len = [0, 1].map(p => (m.isChild(p) ? 87 : 79));
    let ball, bats, held, wait, time, glow, nets, serve = Math.random() < 0.5 ? 0 : 1;

    /** Extrémité d'une batte dans le repère de son joueur. k = -1 à gauche, 1 à droite. */
    const tip = (p, k, a) => ({ x0: k < 0 ? PIVOT : W - PIVOT, y0: line, x1: (k < 0 ? PIVOT : W - PIVOT) - k * Math.cos(a) * len[p], y1: line + Math.sin(a) * len[p] });

    /** Rebond de la bille (repère du joueur) sur un segment épais ; spin : vitesse de rotation du segment. */
    function hit(b, s, thick, bounce, spin = 0) {
      const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
      const t = Math.max(0, Math.min(1, ((b.x - s.x0) * dx + (b.y - s.y0) * dy) / (dx * dx + dy * dy)));
      const px = s.x0 + dx * t, py = s.y0 + dy * t;
      let nx = b.x - px, ny = b.y - py;
      const d = Math.hypot(nx, ny), min = R + thick;
      if (d >= min) return false;
      if (d < 0.01) { nx = 0; ny = -1; } else { nx /= d; ny /= d; }
      b.x = px + nx * min; b.y = py + ny * min;
      const vx = -spin * (py - s.y0), vy = spin * (px - s.x0); // vitesse du point touché
      const rel = (b.vx - vx) * nx + (b.vy - vy) * ny;
      if (rel < 0) { b.vx -= (1 + bounce) * rel * nx; b.vy -= (1 + bounce) * rel * ny; }
      return rel < -90;
    }
    function fly(dt) {
      const p = ball.y > mid ? 0 : 1, kid = m.isChild(p);
      // La table penche vers chaque joueur à partir du milieu.
      ball.vy += (p ? -1 : 1) * PULL * (kid ? 0.72 : 1) * (1 + time * 0.012) * dt;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx) * 0.85; m.sfx('wall'); }
      if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx) * 0.85; m.sfx('wall'); }
      BUMPS.forEach(([x, y, r], i) => {
        const dx = ball.x - x, dy = ball.y - mid - y, d = Math.hypot(dx, dy) || 0.01;
        if (d >= r + R) return;
        const nx = dx / d, ny = dy / d, rel = ball.vx * nx + ball.vy * ny;
        ball.x = x + nx * (r + R); ball.y = mid + y + ny * (r + R);
        const out = Math.max(300, -rel * 0.95);
        if (rel < out) { ball.vx += (out - rel) * nx; ball.vy += (out - rel) * ny; }
        glow[i] = 0.18;
        m.sfx('hit');
      });
      // Le bas de table, dans le repère du joueur concerné.
      const b = { ...m.toSide(p, ball), vx: p ? -ball.vx : ball.vx, vy: p ? -ball.vy : ball.vy };
      let loud = false;
      for (const k of [-1, 1]) {
        const x = k < 0 ? 0 : W, near = k < 0 ? PIVOT : W - PIVOT;
        hit(b, { x0: x, y0: slope, x1: near, y1: line }, 5, 0.25);
        const q = bats[p][k < 0 ? 0 : 1];
        if (hit(b, tip(p, k, q.a), THICK, 0.35, q.spin * -k)) loud = true;
      }
      if (nets[p] && b.y > line + 40 && b.vy > 0) {
        nets[p] = false; // le filet sert une fois
        b.y = line + 40; b.vy = -Math.max(430, b.vy);
        loud = true;
      }
      if (loud) { m.sfx('bump'); m.buzz(12); }
      const v = Math.hypot(b.vx, b.vy), c = v > MAX ? MAX / v : 1;
      Object.assign(ball, p ? { x: W - b.x, y: mid - b.y } : { x: b.x, y: mid + b.y }, { vx: (p ? -b.vx : b.vx) * c, vy: (p ? -b.vy : b.vy) * c });
    }
    return {
      get state() { return { ball, bats, line, mid, len }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        held = [new Map(), new Map()]; nets = [m.isChild(0), m.isChild(1)]; wait = 0.5; time = 0; glow = BUMPS.map(() => 0);
        bats = [0, 1].map(() => [{ a: REST, spin: 0 }, { a: REST, spin: 0 }]);
        const side = serve ? -1 : 1;
        ball = { x: W / 2 + (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 70), y: mid + side * 30, vx: (Math.random() - 0.5) * 120, vy: -side * 40 };
      },
      down(p, pt) { held[p].set(pt.id, m.toSide(p, pt).x < W / 2 ? 0 : 1); },
      up(p, pt) { held[p].delete(pt.id); },
      update(dt) {
        const step = dt / 2;
        for (const p of [0, 1]) for (const i of [0, 1]) {
          const q = bats[p][i], on = [...held[p].values()].includes(i), to = on ? UP : REST;
          if (on && q.a === REST) m.sfx('flip');
          const next = q.a + Math.max(-SWING * dt, Math.min(SWING * 0.6 * dt, to - q.a));
          q.spin = (next - q.a) / dt; q.a = next;
        }
        glow = glow.map(q => q - dt);
        if ((wait -= dt) > 0) return;
        time += dt;
        for (let i = 0; i < 2; i++) fly(step);
        if (ball.y > m.h + R || ball.y < -R) { const p = ball.y > mid ? 0 : 1; serve = 1 - serve; m.win(1 - p, 'Point !'); }
      },
      draw(g) {
        BUMPS.forEach(([x, y, r], i) => {
          const on = glow[i] > 0;
          disc(g, x, mid + y, r + (on ? 3 : 0), on ? COLORS.accent : COLORS.wall); disc(g, x, mid + y, r * 0.55, COLORS.bg[0]);
        });
        for (const p of [0, 1]) m.side(p, () => {
          g.fillStyle = COLORS.board2;
          for (const k of [0, W]) { g.beginPath(); g.moveTo(k, slope); g.lineTo(k ? W - PIVOT : PIVOT, line); g.lineTo(k ? W - PIVOT : PIVOT, mid); g.lineTo(k, mid); g.fill(); }
          g.lineCap = 'round';
          g.strokeStyle = COLORS.wall; g.lineWidth = 10;
          g.beginPath(); g.moveTo(0, slope); g.lineTo(PIVOT, line); g.moveTo(W, slope); g.lineTo(W - PIVOT, line); g.stroke();
          if (nets[p]) {
            g.strokeStyle = COLORS.accent; g.lineWidth = 4; g.setLineDash([2, 9]);
            g.beginPath(); g.moveTo(PIVOT + 8, line + 50); g.lineTo(W - PIVOT - 8, line + 50); g.stroke();
            g.setLineDash([]);
          }
          g.strokeStyle = COLORS.fg[p]; g.lineWidth = THICK * 2;
          for (const k of [-1, 1]) {
            const q = tip(p, k, bats[p][k < 0 ? 0 : 1].a);
            g.beginPath(); g.moveTo(q.x0, q.y0); g.lineTo(q.x1, q.y1); g.stroke();
            disc(g, q.x0, q.y0, 4, COLORS.bg[p]);
          }
        });
        disc(g, ball.x, ball.y, R, COLORS.accent);
        disc(g, ball.x - 3, ball.y - 3, 2.6, COLORS.bg[0]);
      },
    };
  },
};
