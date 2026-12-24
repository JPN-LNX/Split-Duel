import { W, COLORS, disc, rounded } from '../engine.js';
import { boardGame } from './board.js';
import { G } from './reversi-logic.js';

const CELL = 40, SIZE = 8 * CELL;

export default {
  id: 'reversi', name: 'Reversi', target: 1,
  rules: 'Encadre les pions de l’autre pour les retourner. À la fin, le plus de pions gagne.',
  childHelp: 'Enfant : deux coins offerts au départ, 5 indices et 3 coups à reprendre.',
  icon: (f, b, a) => `<rect x="-50" y="-50" width="100" height="100" rx="10" fill="none" stroke="${f}" stroke-width="6"/><path d="M0-50V50M-50 0H50" stroke="${f}" stroke-width="5"/><circle cx="-25" cy="-25" r="16" fill="${f}"/><circle cx="25" cy="25" r="16" fill="${f}"/><circle cx="25" cy="-25" r="16" fill="${a}"/><path d="M-25 9a16 16 0 0 0 0 32z" fill="${f}"/><path d="M-25 9a16 16 0 0 1 0 32z" fill="${a}"/>`,
  create(m) {
    const x0 = (W - SIZE) / 2, y0 = (m.h - SIZE) / 2;
    const kid = m.isChild(0) !== m.isChild(1) ? (m.isChild(0) ? 0 : 1) : -1;
    const gifts = kid < 0 ? [] : [[0, kid], [63, kid]];
    return boardGame(m, {
      G, half: SIZE / 2 + 2, hints: 5, undos: 3, depth: 4,
      init: (_, turn) => G.initial(turn, gifts),
      info: (s, p) => (s.passed && p !== s.turn ? 'aucun coup' : String(G.count(s, p))),
      pick(s, pt) {
        const c = Math.floor((pt.x - x0) / CELL), r = Math.floor((pt.y - y0) / CELL);
        const i = r * 8 + c;
        return c >= 0 && c < 8 && r >= 0 && r < 8 && G.moves(s).includes(i) ? i : null;
      },
      draw(g, s, ui) {
        rounded(g, x0 - 4, y0 - 4, SIZE + 8, SIZE + 8, 10, COLORS.board2);
        const list = G.moves(s);
        for (let i = 0; i < 64; i++) {
          const x = x0 + (i & 7) * CELL, y = y0 + (i >> 3) * CELL, q = s.b[i];
          g.fillStyle = i === ui.hint ? COLORS.hint : COLORS.board;
          g.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
          if (q >= 0) disc(g, x + CELL / 2, y + CELL / 2, 16, COLORS.fg[q]);
          else if (list.includes(i)) disc(g, x + CELL / 2, y + CELL / 2, 5, COLORS.fg[s.turn]);
          if (i === ui.last) disc(g, x + CELL / 2, y + CELL / 2, 4, COLORS.accent);
        }
      },
    });
  },
};
