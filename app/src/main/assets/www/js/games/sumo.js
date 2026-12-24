import { W, COLORS, disc } from '../engine.js';
import { icon } from './icon.js';

const RADIUS = 31, FORCE = 760, DAMP = 2.6, DASH = 340, COOLDOWN = 1.4;

export default {
  id: 'sumo', name: 'Sumo', target: 3, holdOnStart: true, scoreY: 170,
  rules: 'Glisse le doigt pour avancer, tape vite pour charger. Sors l’autre du cercle !',
  childHelp: 'Enfant : ton sumo est plus lourd, donc plus dur à pousser.',
  icon: icon('<circle cx="80" cy="55" r="47" fill="#ffd23f"/><circle cx="80" cy="55" r="41" fill="#fff4dc"/><circle cx="66" cy="42" r="17" fill="#2f73ff" stroke="#1d1740" stroke-width="3"/><circle cx="92" cy="66" r="17" fill="#ff5a52" stroke="#1d1740" stroke-width="3"/><path stroke="#1d1740" stroke-width="3" stroke-linecap="round" d="M64 50l5 3M73 44l3 4M85 62l3 4M92 56l5 3"/>'),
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
      start() {
        ring = 155; time = 0; fallen = null; sticks = [null, null];
        s = [0, 1].map(p => ({ x: cx, y: cy + (p ? -85 : 85), vx: 0, vy: 0, cool: 0, look: p ? Math.PI / 2 : -Math.PI / 2, size: 1 }));
      },
      down(p, pt) { sticks[p] = { id: pt.id, x0: pt.x, y0: pt.y, x: pt.x, y: pt.y, t: time, far: 0 }; },
      move(p, pt) {
        const k = sticks[p];
        if (k?.id !== pt.id) return;
        k.x = pt.x; k.y = pt.y;
        k.far = Math.max(k.far, Math.hypot(k.x - k.x0, k.y - k.y0));
      },
      up(p, pt) {
        const k = sticks[p];
        if (k?.id !== pt.id) return;
        sticks[p] = null;
        if (m.phase === 'play' && fallen === null && k.far < 14 && time - k.t < 0.25) dash(p);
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
            if (rel > 70) { m.sfx('bump'); m.buzz(25); m.burst(a.x + dx * RADIUS, a.y + dy * RADIUS, COLORS.yellow, 8, 160); }
          }
        }
        const out = s.map(o => Math.hypot(o.x - cx, o.y - cy) - ring);
        if (Math.max(...out) > 0) { fallen = out[0] > out[1] ? 0 : 1; m.sfx('hurt'); }
      },
      draw(g) {
        disc(g, cx, cy + 8, ring + 10, COLORS.ink);
        disc(g, cx, cy, ring + 10, COLORS.yellow);
        disc(g, cx, cy, ring, COLORS.cream);
        g.strokeStyle = '#e6c98f'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(cx - 26, cy - 20); g.lineTo(cx + 26, cy - 20); g.moveTo(cx - 26, cy + 20); g.lineTo(cx + 26, cy + 20); g.stroke();
        for (const p of [0, 1]) {
          const o = s[p];
          if (o.size > 0) {
            g.save();
            g.translate(o.x, o.y); g.scale(o.size, o.size); g.rotate(o.look);
            disc(g, 0, 0, RADIUS, COLORS.ink);
            disc(g, 0, 0, RADIUS - 3.5, COLORS.p[p]);
            g.strokeStyle = '#fff'; g.lineWidth = 6; // ceinture
            g.beginPath(); g.arc(0, 0, RADIUS - 8, 1.9, 4.38); g.stroke();
            disc(g, 9, -9, 6, '#fff'); disc(g, 9, 9, 6, '#fff');
            disc(g, 11, -9, 3, COLORS.ink); disc(g, 11, 9, 3, COLORS.ink);
            disc(g, -8, 0, 7, COLORS.ink); // chignon
            g.restore();
            if (o.cool > 0 && fallen === null) {
              g.strokeStyle = COLORS.ink; g.lineWidth = 4;
              g.beginPath(); g.arc(o.x, o.y, RADIUS + 6, -1.57, -1.57 + 6.28 * (1 - o.cool / COOLDOWN)); g.stroke();
            }
          }
          const k = sticks[p];
          if (k && k.far > 6) {
            g.globalAlpha = 0.45;
            disc(g, k.x0, k.y0, 45, COLORS.ink);
            const dx = k.x - k.x0, dy = k.y - k.y0, f = Math.min(1, 45 / (Math.hypot(dx, dy) || 1));
            disc(g, k.x0 + dx * f, k.y0 + dy * f, 20, '#fff');
            g.globalAlpha = 1;
          }
        }
      },
    };
  },
};
