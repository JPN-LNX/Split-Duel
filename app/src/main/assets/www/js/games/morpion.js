import { W, COLORS, rounded } from '../engine.js';
import { boardGame } from './board.js';
import { G } from './morpion-logic.js';

const CELL = 92;

export default {
  id: 'morpion', name: 'Morpion', target: 3,
  rules: 'Aligne trois signes. 3 manches gagnantes. Après une égalité, chacun ne garde que 3 signes.',
  childHelp: 'Enfant : 2 indices et 1 coup à reprendre par manche.',
  icon: (f, b, a) => `<path d="M-18-52V52M18-52V52M-52-18H52M-52 18H52" stroke="${f}" stroke-width="6" stroke-linecap="round"/><path d="M-45-45L-27-27M-27-45L-45-27M-9-9L9 9M9-9L-9 9" stroke="${f}" stroke-width="7" stroke-linecap="round"/><g fill="none" stroke="${a}" stroke-width="7"><circle cx="36" cy="-36" r="9.5"/><circle cx="-36" cy="36" r="9.5"/><circle cx="36" cy="36" r="9.5"/></g>`,
  create(m) {
    const x0 = (W - 3 * CELL) / 2, y0 = (m.h - 3 * CELL) / 2;
    let tied = false;
    return boardGame(m, {
      G, half: 1.5 * CELL, hints: 2, undos: 1, depth: 7,
      init: (_, turn) => G.initial(turn, tied),
      ended(w) { tied = w === null; },
      pick(s, pt) {
        const c = Math.floor((pt.x - x0) / CELL), r = Math.floor((pt.y - y0) / CELL);
        const i = r * 3 + c;
        return c >= 0 && c < 3 && r >= 0 && r < 3 && G.cell(s, i) < 0 ? i : null;
      },
      draw(g, s, ui) {
        rounded(g, x0 - 8, y0 - 8, 3 * CELL + 16, 3 * CELL + 16, 20, COLORS.board);
        const line = G.line(s), fading = line ? -1 : G.fading(s);
        for (let i = 0; i < 9; i++) {
          const x = x0 + (i % 3) * CELL, y = y0 + Math.floor(i / 3) * CELL, q = G.cell(s, i);
          rounded(g, x + 4, y + 4, CELL - 8, CELL - 8, 10, i === ui.hint || line?.includes(i) ? COLORS.hint : COLORS.board2);
          if (q < 0) continue;
          g.save();
          g.translate(x + CELL / 2, y + CELL / 2);
          g.globalAlpha = i === fading ? 0.4 : 1;
          g.strokeStyle = COLORS.fg[q]; g.lineWidth = 13; g.lineCap = 'round';
          g.beginPath();
          if (q) g.arc(0, 0, 21, 0, 7); else { g.moveTo(-19, -19); g.lineTo(19, 19); g.moveTo(19, -19); g.lineTo(-19, 19); }
          g.stroke();
          g.restore();
        }
      },
    });
  },
};
