import { W, COLORS, disc, rounded } from '../engine.js';
import { boardGame } from './board.js';
import { G, isKing, owner } from './dames-logic.js';

const CELL = 40, SIZE = 8 * CELL, FEWER = 3;

export default {
  id: 'dames', name: 'Dames', target: 1,
  rules: 'Touche un pion, puis sa case d’arrivée. Prendre est obligatoire. Prends ou bloque tous les pions de l’autre.',
  childHelp: `Enfant : l’adulte joue avec ${FEWER} pions de moins. Tu as 5 indices et 3 coups à reprendre.`,
  icon: (f, b, a) => `<rect x="-52" y="-52" width="104" height="104" rx="10" fill="${f}"/>${Array.from({ length: 16 }, (_, i) => ((i % 4) + (i >> 2)) % 2 ? '' : `<rect x="${-46 + (i % 4) * 23}" y="${-46 + (i >> 2) * 23}" width="23" height="23" fill="${b}"/>`).join('')}${[[-34.5, 34.5], [11.5, 34.5], [-11.5, 11.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${a}"/>`).join('')}<circle cx="11.5" cy="-11.5" r="8" fill="${f}" stroke="${b}" stroke-width="3"/><circle cx="-11.5" cy="-34.5" r="8" fill="${f}" stroke="${b}" stroke-width="3"/><circle cx="34.5" cy="-34.5" r="8" fill="${f}" stroke="${b}" stroke-width="3"/>`,
  create(m) {
    const x0 = (W - SIZE) / 2, y0 = (m.h - SIZE) / 2;
    const fewer = [0, 1].map(p => (!m.isChild(p) && m.isChild(1 - p) ? FEWER : 0));
    const xy = i => [x0 + ((i & 7) + 0.5) * CELL, y0 + ((i >> 3) + 0.5) * CELL];
    return boardGame(m, {
      G, half: SIZE / 2 + 2, hints: 5, undos: 3, depth: 5,
      init: (_, turn) => G.initial(turn, fewer),
      info: (s, p) => `${G.count(s, p)} pion${G.count(s, p) > 1 ? 's' : ''}`,
      pick(s, pt, ui) {
        const c = Math.floor((pt.x - x0) / CELL), r = Math.floor((pt.y - y0) / CELL);
        if (c < 0 || c > 7 || r < 0 || r > 7) return null;
        const i = r * 8 + c, list = G.moves(s), from = s.chain >= 0 ? s.chain : ui.selected;
        const mv = list.find(q => q.from === from && q.to === i);
        if (mv) return mv;
        ui.selected = list.some(q => q.from === i) ? i : null;
        return null;
      },
      draw(g, s, ui) {
        rounded(g, x0 - 4, y0 - 4, SIZE + 8, SIZE + 8, 8, COLORS.board2);
        const list = G.winner(s) === undefined ? G.moves(s) : [];
        const from = s.chain >= 0 ? s.chain : ui.selected;
        for (let i = 0; i < 64; i++) {
          const x = x0 + (i & 7) * CELL, y = y0 + (i >> 3) * CELL;
          if (((i >> 3) + i) % 2 === 0) { g.fillStyle = COLORS.board; g.fillRect(x, y, CELL, CELL); }
          if (ui.hint && (i === ui.hint.from || i === ui.hint.to)) { g.fillStyle = COLORS.hint; g.fillRect(x, y, CELL, CELL); }
        }
        for (const q of list) {
          if (q.from === from) disc(g, ...xy(q.to), 8, COLORS.hint);
          // Quand une prise est obligatoire, on montre les pions concernés.
          if (q.from === from || q.cap >= 0) disc(g, ...xy(q.from), 18.5, COLORS.hint);
        }
        s.b.forEach((q, i) => {
          if (!q) return;
          const p = owner(q), [x, y] = xy(i);
          disc(g, x, y, 15.5, COLORS.fg[p]);
          if (isKing(q)) { disc(g, x, y, 9, COLORS.accent); disc(g, x, y, 4, COLORS.fg[p]); }
        });
      },
    });
  },
};
