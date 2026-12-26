import { W, COLORS, disc, rounded, clamp } from '../engine.js';

const GOAL = 92, PULL = 30, DRAG = 3.4, CHILD = 1.8, GAP = 0.045;

export default {
  id: 'corde', name: 'Tir à la corde', target: 3,
  rules: 'Tape de ton côté, le plus vite possible, pour tirer la corde. Amène le nœud derrière ta ligne. 3 manches gagnantes.',
  childHelp: 'Enfant : chacun de tes appuis tire presque deux fois plus fort.',
  icon: (f, b, a) => `<path d="M-50 12H50" stroke="${a}" stroke-width="8" stroke-linecap="round"/><path d="M-9 12h18l-4 26-5-7-5 7z" fill="${a}"/>${[-1, 1].map(d => `<g transform="scale(${d} 1)"><g transform="rotate(16 34 10)"><rect x="20" y="-14" width="30" height="50" rx="14" fill="${f}"/><circle cx="35" cy="-24" r="15" fill="${f}"/><circle cx="29" cy="-26" r="3.5" fill="${b}"/></g></g>`).join('')}`,
  create(m) {
    const mid = m.h / 2, power = [0, 1].map(p => PULL * (m.isChild(p) ? CHILD : 1));
    let pos, v, time, last, kick, endT, winner; // pos : écart du nœud, positif vers le joueur du bas

    /** Un tireur, dessiné dans le repère de son camp : la corde vient du milieu, vers y négatif. */
    function puller(g, y, side, back, ink, paper) {
      g.save();
      g.translate(W / 2 + side * 17, y);
      g.rotate(side * back * 0.12);
      g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = ink;
      const foot = 26 + back * 5; // jambes tendues quand il tire
      for (const x of [-9, 9]) { g.beginPath(); g.moveTo(x * 0.6, 8); g.lineTo(x * 1.5, foot); g.stroke(); }
      g.beginPath(); g.moveTo(side * 6, 0); g.lineTo(-side * 17, -19); g.stroke();
      rounded(g, -13, -14 + back * 3, 26, 30, 12, ink);
      disc(g, 0, -11 + back * 5, 12, ink);
      for (const x of [-4.5, 4.5]) disc(g, x, -15 + back * 5, 2.4, paper);
      g.restore();
    }

    return {
      get state() { return { pos, time }; }, // lu par le téléphone (bots.js) et les tests
      start() { pos = v = time = 0; last = [-1, -1]; kick = [0, 0]; endT = 0; winner = null; },
      down(p) {
        // Une main posée à plat ne compte pas pour cinq appuis.
        if (endT || time - last[p] < GAP) return;
        last[p] = time; kick[p] = 1;
        v += (p ? -1 : 1) * power[p] * (1 + time / 12); // la corde cède de plus en plus : pas de manche sans fin
        m.sfx('crumb');
      },
      update(dt) {
        time += dt;
        for (const p of [0, 1]) kick[p] = Math.max(0, kick[p] - dt * 6);
        if (endT) {
          pos += (winner ? -1 : 1) * 130 * dt;
          if ((endT -= dt) <= 0) { endT = 0.01; m.win(winner, 'Gagné !'); }
          return;
        }
        v *= Math.exp(-DRAG * dt);
        pos += v * dt;
        if (Math.abs(pos) >= GOAL) {
          winner = pos > 0 ? 0 : 1; endT = 0.5;
          m.sfx('clear'); m.buzz(50);
          m.burst(W / 2, mid + pos, COLORS.fg[winner], 16);
        }
      },
      draw(g) {
        const knot = mid + pos;
        for (const p of [0, 1]) m.side(p, () => {
          // Ligne à atteindre, avec le terrain gagné derrière elle.
          for (let x = 48; x < W - 48; x += 24) rounded(g, x, GOAL - 2.5, 14, 5, 2.5, COLORS.fg[p]);
          const room = clamp((p ? -pos : pos) / GOAL, 0, 1);
          if (room > 0) { g.globalAlpha = 0.16; g.fillStyle = COLORS.fg[p]; g.fillRect(0, 0, W, GOAL * room); g.globalAlpha = 1; }
        });
        rounded(g, W / 2 - 4, knot - mid - 240, 8, m.h + 480, 4, COLORS.tones[2]);
        for (const p of [0, 1]) m.side(p, () => {
          const own = p ? -pos : pos, lose = winner === 1 - p && endT > 0;
          [[72, -1], [118, 1], [164, -1]].forEach(([y, side], i) => {
            const pull = lose ? -1.5 : kick[p] * (1 - i * 0.12);
            puller(g, y + own + pull * 5, side, pull, COLORS.fg[p], COLORS.bg[p]);
          });
          if (time < 1.6 && m.phase === 'play') {
            rounded(g, W / 2 - 95, mid - 86, 190, 52, 16, COLORS.fg[p]);
            m.text('Tape vite !', W / 2, mid - 60, 30, COLORS.bg[p]);
          }
        });
        disc(g, W / 2, knot, 13, COLORS.accent);
        disc(g, W / 2, knot, 5, COLORS.bg[0]);
      },
    };
  },
};
