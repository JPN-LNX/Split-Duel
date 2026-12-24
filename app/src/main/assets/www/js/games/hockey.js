import { W, COLORS, clamp, disc } from '../engine.js';
import { icon } from './icon.js';

const PR = 17, MAX = 950, REACH = 2400;

export default {
  id: 'hockey', name: 'Air hockey', target: 5, holdOnStart: true,
  rules: 'Pousse le palet dans le but d’en face. 5 buts gagnants.',
  childHelp: 'Enfant : grand maillet, et un but plus petit à défendre.',
  icon: icon('<circle cx="80" cy="55" r="24" fill="none" stroke="#fff" stroke-width="3"/><path stroke="#fff" stroke-width="3" d="M-50 55h260"/><circle cx="50" cy="28" r="15" fill="#1a4ec4"/><circle cx="50" cy="28" r="7" fill="#fff"/><circle cx="108" cy="84" r="15" fill="#c9302f"/><circle cx="108" cy="84" r="7" fill="#fff"/><circle cx="86" cy="54" r="9" fill="#ffd23f"/>'),
  create(m) {
    const h = m.h, cx = W / 2;
    const mr = [0, 1].map(p => (m.isChild(p) ? 40 : 31));
    const goal = [0, 1].map(p => (m.isChild(p) ? 100 : 160));
    let mallets, puck, still, serve = null;

    const bound = (p, pt) => ({
      x: clamp(pt.x, mr[p], W - mr[p]),
      y: p ? clamp(pt.y, mr[p], h / 2 - mr[p]) : clamp(pt.y, h / 2 + mr[p], h - mr[p]),
    });
    const follow = (p, pt) => { mallets[p].goal = bound(p, pt); };

    function hit(p) {
      const k = mallets[p];
      let dx = puck.x - k.x, dy = puck.y - k.y;
      const min = PR + mr[p], d = Math.hypot(dx, dy);
      if (d >= min) return;
      if (d < 0.01) { dx = 0; dy = p ? 1 : -1; } else { dx /= d; dy /= d; }
      puck.x = k.x + dx * min; puck.y = k.y + dy * min;
      const rel = (puck.vx - k.vx) * dx + (puck.vy - k.vy) * dy;
      if (rel < 0) {
        puck.vx -= 1.85 * rel * dx; puck.vy -= 1.85 * rel * dy;
        if (rel < -60) { m.sfx('hit'); m.buzz(12); }
      }
    }

    function walls() {
      if (puck.x < PR) { puck.x = PR; puck.vx = Math.abs(puck.vx) * 0.9; m.sfx('wall'); }
      if (puck.x > W - PR) { puck.x = W - PR; puck.vx = -Math.abs(puck.vx) * 0.9; m.sfx('wall'); }
      for (const p of [0, 1]) {
        const depth = p ? PR - puck.y : puck.y - (h - PR);
        if (depth <= 0) continue;
        const room = goal[p] / 2 - PR;
        if (Math.abs(puck.x - cx) <= room + (puck.inGoal ? PR : 0)) {
          puck.inGoal = true; // Entre les poteaux : le palet continue sa course.
          puck.x = clamp(puck.x, cx - room, cx + room);
        } else {
          puck.y = p ? PR : h - PR;
          puck.vy = (p ? 1 : -1) * Math.abs(puck.vy) * 0.9;
          m.sfx('wall');
        }
        return;
      }
      puck.inGoal = false;
    }

    return {
      start() {
        mallets = [0, 1].map(p => ({ x: cx, y: p ? 110 : h - 110, vx: 0, vy: 0, goal: null }));
        puck = { x: cx, y: h / 2 + (serve === null ? 0 : serve ? -70 : 70), vx: 0, vy: 0 };
        still = 0;
      },
      down: follow, move: follow,
      update(dt) {
        for (const p of [0, 1]) {
          const k = mallets[p], t = k.goal ?? k;
          const dx = t.x - k.x, dy = t.y - k.y, d = Math.hypot(dx, dy);
          const f = d > REACH * dt ? (REACH * dt) / d : 1;
          // Vitesse lissée : les écrans tactiles envoient des positions par à-coups.
          k.vx += ((dx * f) / dt - k.vx) * 0.25; k.vy += ((dy * f) / dt - k.vy) * 0.25;
          k.x += dx * f; k.y += dy * f;
        }
        puck.x += puck.vx * dt; puck.y += puck.vy * dt;
        const drag = Math.exp(-0.45 * dt);
        puck.vx *= drag; puck.vy *= drag;
        hit(0); hit(1);
        const v = Math.hypot(puck.vx, puck.vy);
        if (v > MAX) { puck.vx *= MAX / v; puck.vy *= MAX / v; }
        walls();
        // Palet oublié dans un coin : il repart doucement vers le centre.
        still = v < 12 ? still + dt : 0;
        if (still > 5) {
          const dx = cx - puck.x, dy = h / 2 - puck.y, d = Math.hypot(dx, dy);
          if (d > 40) { puck.vx = (dx / d) * 160; puck.vy = (dy / d) * 160; }
          still = 0;
        }
        if (puck.y > h + PR) { serve = 0; m.win(1, 'But !'); }
        if (puck.y < -PR) { serve = 1; m.win(0, 'But !'); }
      },
      draw(g) {
        g.strokeStyle = '#ffffffb0'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(44, h / 2); g.lineTo(W - 44, h / 2); g.stroke();
        g.beginPath(); g.arc(cx, h / 2, 62, 0, 7); g.stroke();
        for (const p of [0, 1]) {
          const y = p ? 0 : h, w = goal[p];
          g.beginPath(); g.arc(cx, y, w / 2 + 26, 0, 7); g.stroke();
          g.fillStyle = COLORS.ink;
          g.fillRect(cx - w / 2, p ? 0 : h - 10, w, 10);
          disc(g, cx - w / 2, y, 11, '#fff'); disc(g, cx + w / 2, y, 11, '#fff');
        }
        disc(g, puck.x, puck.y + 3, PR, COLORS.ink);
        disc(g, puck.x, puck.y, PR, COLORS.yellow);
        for (const p of [0, 1]) {
          const k = mallets[p];
          disc(g, k.x, k.y + 4, mr[p], COLORS.ink);
          disc(g, k.x, k.y, mr[p], COLORS.dark[p]);
          disc(g, k.x, k.y, mr[p] * 0.72, COLORS.p[p]);
          disc(g, k.x, k.y, mr[p] * 0.42, '#fff');
        }
      },
    };
  },
};
