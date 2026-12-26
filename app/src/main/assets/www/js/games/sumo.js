import { W, COLORS, disc, rounded } from '../engine.js';
import { stick, drag } from './stick.js';

const RADIUS = 31, FORCE = 760, DAMP = 2.6, DASH = 340, COOLDOWN = 1.4;

const rikishi = (c, b) => `<g fill="${c}"><circle cx="12" cy="-29" r="12"/><circle cx="6" cy="-43" r="5.5"/><ellipse cx="-4" cy="2" rx="24" ry="21"/><path d="M-26 8L-34 40H-15L-6 22L2 40H21L18 8z"/></g><path d="M8-10L31-15" stroke="${c}" stroke-width="11" stroke-linecap="round"/><path d="M-28 11Q-4 24 19 10" stroke="${b}" stroke-width="6.5" fill="none"/>`;

export default {
  id: 'sumo', name: 'Sumo', target: 3, holdOnStart: true, scoreY: 176,
  rules: 'Glisse le doigt pour avancer, tape vite pour charger. Sors l’autre du cercle !',
  childHelp: 'Enfant : ton sumo est plus lourd, donc plus dur à pousser.',
  icon: (f, b, a) => `<g transform="translate(-33 4)">${rikishi(f, b)}</g><g transform="translate(33 4) scale(-1 1)">${rikishi(a, b)}</g><path d="M-66 50H66" stroke="${f}" stroke-width="6" stroke-linecap="round"/>`,
  create(m) {
    const cx = W / 2, cy = m.h / 2;
    const mass = [0, 1].map(p => (m.isChild(p) ? 1.25 : 1));
    let s, ring, time, sticks = [null, null], fallen;

    function dash(p) {
      const a = s[p], b = s[1 - p];
      if (a.cool > 0) return;
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      a.vx += ((b.x - a.x) / d) * DASH; a.vy += ((b.y - a.y) / d) * DASH;
      a.cool = COOLDOWN;
      m.sfx('dash');
    }

    return {
      get fighters() { return s; }, // lu par les tests
      get state() { return { s, cx, cy, ring }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        ring = 155; time = 0; fallen = null; sticks = [null, null];
        s = [0, 1].map(p => ({ x: cx, y: cy + (p ? -85 : 85), vx: 0, vy: 0, cool: 0, look: p ? Math.PI / 2 : -Math.PI / 2, size: 1 }));
      },
      down(p, pt) {
        // Un deuxième doigt charge pendant que le premier dirige.
        if (!sticks[p]) sticks[p] = stick(pt, time);
        else if (fallen === null) dash(p);
      },
      move(p, pt) {
        const k = sticks[p];
        if (k?.id !== pt.id) return;
        drag(k, pt, 45);
      },
      up(p, pt) {
        const k = sticks[p];
        if (k?.id !== pt.id) return;
        sticks[p] = null;
        if (m.phase === 'play' && !m.paused && fallen === null && k.far < 14 && time - k.t < 0.25) dash(p);
      },
      update(dt) {
        time += dt;
        if (fallen !== null) {
          const f = s[fallen];
          f.size -= dt * 2; f.x += f.vx * dt; f.y += f.vy * dt;
          if (f.size <= 0) { f.size = 0; m.win(1 - fallen, 'Sorti !'); }
          return;
        }
        if (time > 12) ring = Math.max(30, ring - 6 * dt);
        for (const p of [0, 1]) {
          const a = s[p], k = sticks[p];
          a.cool = Math.max(0, a.cool - dt);
          if (k) {
            const dx = k.x - k.x0, dy = k.y - k.y0, d = Math.hypot(dx, dy);
            if (d > 6) {
              const f = Math.min(d / 45, 1) * FORCE;
              a.vx += (dx / d) * f * dt; a.vy += (dy / d) * f * dt;
              a.look = Math.atan2(dy, dx);
            }
          }
          const q = Math.exp(-DAMP * dt);
          a.vx *= q; a.vy *= q; a.x += a.vx * dt; a.y += a.vy * dt;
        }
        const [a, b] = s;
        let dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < RADIUS * 2) {
          dx /= d; dy /= d;
          const sum = mass[0] + mass[1], over = RADIUS * 2 - d;
          a.x -= dx * over * (mass[1] / sum); a.y -= dy * over * (mass[1] / sum);
          b.x += dx * over * (mass[0] / sum); b.y += dy * over * (mass[0] / sum);
          const rel = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
          if (rel > 0) {
            const j = ((1 + 0.9) * rel) / (1 / mass[0] + 1 / mass[1]);
            a.vx -= (j / mass[0]) * dx; a.vy -= (j / mass[0]) * dy;
            b.vx += (j / mass[1]) * dx; b.vy += (j / mass[1]) * dy;
            if (rel > 70) { m.sfx('bump'); m.buzz(25); m.burst(a.x + dx * RADIUS, a.y + dy * RADIUS, COLORS.fg[1], 8, 160); }
          }
        }
        const out = s.map(o => Math.hypot(o.x - cx, o.y - cy) - ring);
        if (Math.max(...out) > 0) { fallen = out[0] > out[1] ? 0 : 1; m.sfx('hurt'); }
      },
      draw(g) {
        disc(g, cx, cy, ring, COLORS.board);
        rounded(g, cx - 26, cy - 24, 52, 5, 2, COLORS.board2); rounded(g, cx - 26, cy + 19, 52, 5, 2, COLORS.board2);
        for (const p of [0, 1]) {
          const o = s[p], ink = COLORS.fg[p], paper = COLORS.bg[p];
          if (o.size > 0) {
            // Liseré gris : le lutteur reste visible quand il sort du cercle.
            g.save();
            g.translate(o.x, o.y); g.scale(o.size, o.size); g.rotate(o.look);
            disc(g, -RADIUS - 1, 0, 9, COLORS.grey); disc(g, 0, 0, RADIUS + 1.5, COLORS.grey);
            disc(g, -RADIUS - 1, 0, 7.5, ink); disc(g, 0, 0, RADIUS, ink); // chignon et corps
            g.strokeStyle = COLORS.accent; g.lineWidth = 6; // ceinture
            g.beginPath(); g.arc(0, 0, RADIUS - 8, 1.9, 4.38); g.stroke();
            disc(g, 11, -9, 5, paper); disc(g, 11, 9, 5, paper);
            g.restore();
            if (o.cool > 0 && fallen === null) {
              g.strokeStyle = ink; g.lineWidth = 4;
              g.beginPath(); g.arc(o.x, o.y, RADIUS + 7, -1.57, -1.57 + 6.28 * (1 - o.cool / COOLDOWN)); g.stroke();
            }
          }
          const k = sticks[p];
          if (k && k.far > 6) {
            g.globalAlpha = 0.35;
            disc(g, k.x0, k.y0, 45, COLORS.grey);
            g.globalAlpha = 1;
            const dx = k.x - k.x0, dy = k.y - k.y0, f = Math.min(1, 45 / (Math.hypot(dx, dy) || 1));
            disc(g, k.x0 + dx * f, k.y0 + dy * f, 18, ink);
          }
        }
      },
    };
  },
};
