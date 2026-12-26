import { W, COLORS, clamp, disc, rounded } from '../engine.js';

const EDGE = 62, FLIGHT = 0.95, PULL = 135, RELOAD = 1.1;

export default {
  id: 'canons', name: 'Duel de canons', target: 3, holdOnStart: true,
  rules: 'Tire en arrière puis lâche : la direction donne l’angle, la longueur donne la force. 3 touches gagnantes.',
  childHelp: 'Enfant : tu vois où le boulet va tomber, et ton boulet fait un plus gros impact.',
  icon: (f, b, a) => `<g transform="rotate(-38 -18 22)"><path d="M-40 6H26a5 5 0 0 1 5 5V33a5 5 0 0 1-5 5H-40a16 16 0 0 1 0-32z" fill="${f}"/></g><circle cx="-20" cy="34" r="17" fill="${f}" stroke="${b}" stroke-width="5"/><circle cx="-20" cy="34" r="5" fill="${b}"/><circle cx="42" cy="-40" r="12" fill="${a}"/><path d="M24-22l-4 5M52-18l3 6M20-48l-7-1" stroke="${a}" stroke-width="5" stroke-linecap="round"/>`,
  create(m) {
    const y = [m.h - EDGE, EDGE], full = m.h - 2 * EDGE;
    const blast = [0, 1].map(p => (m.isChild(p) ? 62 : 42));
    let x, phase, rate, aim, queued, load, shells, marks;

    /** Visée dans le repère de l'écran : direction et point de chute. */
    function target(p, k = aim[p]) {
      const dx = k.x0 - k.x, dy = k.y0 - k.y, d = Math.hypot(dx, dy);
      if (d < 16) return null;
      const range = (Math.min(d, PULL) / PULL) * full * 1.15;
      return { x: x[p] + (dx / d) * range, y: y[p] + (dy / d) * range, a: Math.atan2(dy, dx), f: Math.min(d, PULL) / PULL };
    }
    function shoot(p) {
      const t = target(p, queued[p]);
      queued[p] = null; load[p] = RELOAD;
      shells.push({ p, x0: x[p], y0: y[p], x: t.x, y: t.y, t: 0 });
      m.sfx('bump'); m.buzz(25);
    }
    return {
      get state() { return { x, y, load, power: (full * 1.15) / PULL, at: (p, t) => W / 2 + Math.sin(phase[p] + rate[p] * t) * 130, flight: FLIGHT }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        phase = [Math.random() * 6, Math.random() * 6]; rate = [0, 1].map(() => 0.5 + Math.random() * 0.35);
        x = phase.map(a => W / 2 + Math.sin(a) * 130);
        aim = [null, null]; queued = [null, null]; load = [0, 0]; shells = []; marks = [];
      },
      down(p, pt) { aim[p] ??= { id: pt.id, x0: pt.x, y0: pt.y, x: pt.x, y: pt.y }; },
      move(p, pt) { if (aim[p]?.id === pt.id) { aim[p].x = pt.x; aim[p].y = pt.y; } },
      up(p, pt) {
        if (aim[p]?.id !== pt.id) return;
        // Le tir part tout de suite, ou dès que le canon est rechargé.
        if (target(p) && m.phase === 'play' && !m.paused) queued[p] = aim[p];
        aim[p] = null;
      },
      update(dt) {
        for (const p of [0, 1]) {
          load[p] = Math.max(0, load[p] - dt);
          phase[p] += rate[p] * dt;
          x[p] = W / 2 + Math.sin(phase[p]) * 130; // le canon glisse sur son rail
          if (queued[p] && load[p] <= 0) shoot(p);
        }
        for (const k of marks) k.t -= dt;
        marks = marks.filter(k => k.t > 0);
        const hits = [];
        for (const s of shells) {
          s.t += dt / FLIGHT;
          if (s.t < 1) continue;
          const e = 1 - s.p;
          marks.push({ x: s.x, y: s.y, r: blast[s.p], t: 0.7 });
          m.burst(s.x, s.y, COLORS.accent, 16, 240);
          m.sfx('drop');
          if (Math.hypot(s.x - x[e], s.y - y[e]) < blast[s.p] + 8) hits.push(s.p);
        }
        shells = shells.filter(s => s.t < 1);
        if (hits.length) { m.sfx('hurt'); m.buzz(80); m.win(hits.length > 1 ? null : hits[0], 'Touché !'); }
      },
      draw(g) {
        for (const k of marks) { g.globalAlpha = clamp(k.t * 1.4, 0, 1); disc(g, k.x, k.y, k.r, COLORS.accent); g.globalAlpha = 1; }
        for (const p of [0, 1]) {
          const ink = COLORS.fg[p], t = aim[p] && target(p);
          rounded(g, 40, y[p] - 2, W - 80, 4, 2, COLORS.grey);
          if (t) {
            g.strokeStyle = COLORS.accent; g.lineWidth = 5; g.lineCap = 'round';
            if (m.isChild(p)) {
              g.setLineDash([2, 13]);
              g.beginPath(); g.moveTo(x[p], y[p]); g.lineTo(t.x, t.y); g.stroke();
              g.setLineDash([]);
              g.beginPath(); g.arc(t.x, t.y, blast[p] * 0.6, 0, 7); g.stroke();
            }
            const k = aim[p]; // fronde : du doigt au point de départ
            g.beginPath(); g.moveTo(k.x0, k.y0); g.lineTo(k.x, k.y); g.stroke();
            disc(g, k.x, k.y, 16, ink); disc(g, k.x0, k.y0, 6, COLORS.accent);
          }
          g.save();
          g.translate(x[p], y[p]);
          g.rotate(t ? t.a : p ? Math.PI / 2 : -Math.PI / 2);
          rounded(g, -16, -13, 58, 26, 7, ink);
          disc(g, 0, 0, 22, ink);
          g.restore();
          disc(g, x[p], y[p], 11, load[p] > 0 ? COLORS.grey : COLORS.accent);
        }
        for (const s of shells) {
          const h = Math.sin(s.t * Math.PI); // le boulet grossit en montant
          disc(g, s.x0 + (s.x - s.x0) * s.t, s.y0 + (s.y - s.y0) * s.t, 9 + 12 * h, COLORS.accent);
        }
      },
    };
  },
};
