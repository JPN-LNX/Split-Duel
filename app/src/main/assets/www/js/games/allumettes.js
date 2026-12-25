import { W, COLORS, rounded } from '../engine.js';
import { boardGame } from './board.js';
import { G } from './allumettes-logic.js';

const HALF = 104, COLS = 7, GAP = 42, ROW = 64, LONG = 50;
const BW = 100, BH = 66, BY = HALF + 124;
const btnX = n => W / 2 + (n - 2) * (BW + 10) - BW / 2;

export default {
  id: 'allumettes', name: 'Allumettes', target: 3,
  rules: 'À ton tour, retire 1, 2 ou 3 allumettes. Celui qui prend la dernière perd. 3 manches gagnantes.',
  childHelp: 'Enfant : le nombre de départ t’avantage. Tu as 3 indices et 3 coups à reprendre par manche.',
  icon: (f, b, a) => [-36, -12, 12].map(x => `<rect x="${x - 4}" y="-34" width="8" height="78" rx="4" fill="${f}"/><ellipse cx="${x}" cy="-36" rx="8.5" ry="12" fill="${a}"/>`).join('') + `<g transform="rotate(24 40 10)"><rect x="34" y="-32" width="8" height="78" rx="4" fill="${f}"/><ellipse cx="38" cy="-34" rx="8.5" ry="12" fill="${a}"/></g>`,
  create(m) {
    const kid = m.isChild(0) !== m.isChild(1) ? (m.isChild(0) ? 0 : 1) : -1;
    const y0 = m.h / 2;
    return boardGame(m, {
      G, half: HALF, hints: 3, undos: 3, depth: 1,
      init: (_, turn) => G.initial(turn, kid),
      info: s => (s.n ? `${s.n} allumette${s.n > 1 ? 's' : ''}` : ''),
      pick(s, pt) {
        const q = m.toSide(s.turn, pt);
        if (q.y < BY || q.y > BY + BH) return null;
        return G.moves(s).find(n => q.x >= btnX(n) && q.x <= btnX(n) + BW) ?? null;
      },
      draw(g, s, ui) {
        rounded(g, 40, y0 - HALF, W - 80, HALF * 2, 14, COLORS.board);
        // Les allumettes tout juste retirées restent en transparence.
        for (let i = 0; i < s.n + s.taken; i++) {
          const x = W / 2 + (i % COLS - (COLS - 1) / 2) * GAP, y = y0 + (Math.floor(i / COLS) - 1) * ROW;
          g.save();
          g.translate(x, y); g.rotate(((i * 7) % 5 - 2) * 0.035);
          if (i >= s.n) g.globalAlpha = 0.16;
          rounded(g, -3, -LONG / 2 + 4, 6, LONG - 4, 3, COLORS.tones[2]);
          g.beginPath(); g.ellipse(0, -LONG / 2 + 5, 5.5, 8, 0, 0, 7);
          g.fillStyle = COLORS.accent; g.fill();
          g.restore();
        }
        if (m.phase !== 'play') return;
        for (const p of m.seats) m.side(p, () => {
          const mine = s.turn === p && s.n > 0;
          for (const n of [1, 2, 3]) {
            const hint = mine && ui.hint === n, x = btnX(n) + BW / 2;
            g.globalAlpha = mine && n <= s.n ? 1 : 0.25;
            rounded(g, btnX(n), BY, BW, BH, 16, hint ? COLORS.accent : COLORS.fg[p]);
            m.text(`−${n}`, x, BY + BH / 2, 34, hint ? COLORS.dark : COLORS.bg[p]);
            g.globalAlpha = 1;
          }
        });
      },
    });
  },
};
