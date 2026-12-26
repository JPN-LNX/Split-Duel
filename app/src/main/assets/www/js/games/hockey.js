import { W, COLORS, clamp, disc } from '../engine.js';

const PR = 17, MAX = 950, REACH = 2400;

export default {
  id: 'hockey', name: 'Air hockey', target: 5, holdOnStart: true,
  rules: 'Pousse le palet dans le but d’en face. 5 buts gagnants.',
  childHelp: 'Enfant : grand maillet, et un but plus petit à défendre.',
  icon: (f, b, a) => `<rect x="-36" y="-56" width="72" height="112" rx="16" fill="none" stroke="${f}" stroke-width="6"/><path d="M-36 0H36" stroke="${f}" stroke-width="4"/><circle r="15" fill="${b}" stroke="${f}" stroke-width="4"/><path d="M-15-56H15M-15 56H15" stroke="${b}" stroke-width="8"/><circle cx="-10" cy="-32" r="12" fill="${f}"/><circle cx="-10" cy="-32" r="4.5" fill="${b}"/><circle cx="8" cy="34" r="12" fill="${a}"/><circle cx="8" cy="34" r="4.5" fill="${b}"/><circle r="7" fill="${f}"/>`,
  create(m) {
    const h = m.h, cx = W / 2;
    const mr = [0, 1].map(p => (m.isChild(p) ? 40 : 31));
    const goal = [0, 1].map(p => (m.isChild(p) ? 100 : 160));
    let mallets, puck, still, serve = null;

    const bound = (p, pt) => ({
      x: clamp(pt.x, mr[p], W - mr[p]),
      y: p ? clamp(pt.y, mr[p], h / 2 - mr[p]) : clamp(pt.y, h / 2 + mr[p], h - mr[p]),
    });
    const finger = [null, null];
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
      get state() { return { mallets, puck, reach: mr }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        mallets = [0, 1].map(p => ({ x: cx, y: p ? 110 : h - 110, vx: 0, vy: 0, goal: null }));
        puck = { x: cx, y: h / 2 + (serve === null ? 0 : serve ? -70 : 70), vx: 0, vy: 0 };
        still = 0;
      },
      // Le dernier doigt posé dirige ; une paume qui traîne ne gêne pas.
      down(p, pt) { finger[p] = pt.id; follow(p, pt); },
      move(p, pt) { if (finger[p] === pt.id) follow(p, pt); },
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
        g.lineWidth = 4;
        for (const p of [0, 1]) m.side(p, () => {
          const y = h / 2, w = goal[p];
          g.strokeStyle = COLORS.fg[p];
          g.beginPath(); g.arc(cx, 0, 62, 0, Math.PI); g.stroke();
          g.beginPath(); g.arc(cx, y, w / 2 + 26, Math.PI, Math.PI * 2); g.stroke();
          g.fillStyle = COLORS.fg[p]; g.fillRect(0, y - 8, W, 8);
          g.fillStyle = COLORS.accent; g.fillRect(cx - w / 2, y - 8, w, 8);
          const k = m.toSide(p, mallets[p]);
          disc(g, k.x, k.y, mr[p], COLORS.fg[p]);
          disc(g, k.x, k.y, mr[p] * 0.4, COLORS.bg[p]);
        });
        disc(g, puck.x, puck.y, PR, COLORS.accent);
      },
    };
  },
};
