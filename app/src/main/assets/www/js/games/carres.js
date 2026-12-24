import { W, COLORS, disc, rounded } from '../engine.js';
import { boardGame } from './board.js';
import { G, N, EDGES, horizontal, origin } from './carres-logic.js';

const CELL = 58, SIZE = N * CELL, BONUS = 3;

export default {
  id: 'carres', name: 'Points et carrés', target: 1,
  rules: 'Trace un trait entre deux points. Ferme un carré pour le gagner et rejouer. Le plus de carrés gagne.',
  childHelp: `Enfant : ${BONUS} carrés d’avance, 5 indices et 3 coups à reprendre.`,
  icon: (f, b, a) => `<rect x="-44" y="-44" width="44" height="44" fill="${a}"/><path d="M-44-44H44M-44-44V44M0-44V0M-44 0H0M44-44V0M0 44H44" stroke="${f}" stroke-width="7"/>${[-44, 0, 44].flatMap(x => [-44, 0, 44].map(y => `<circle cx="${x}" cy="${y}" r="9" fill="${f}"/>`)).join('')}`,
  create(m) {
    const x0 = (W - SIZE) / 2, y0 = (m.h - SIZE) / 2;
    const bonus = [0, 1].map(p => (m.isChild(p) && !m.isChild(1 - p) ? BONUS : 0));
    return boardGame(m, {
      G, half: SIZE / 2 + 8, hints: 5, undos: 3, depth: 2,
      init: (_, turn) => G.initial(turn, bonus),
      info: (s, p) => `${G.count(s, p)} carré${G.count(s, p) > 1 ? 's' : ''}`,
      pick(s, pt) {
        // Le trait le plus proche, même touché près d'un point ; rien s'il est déjà tracé.
        let near = null, dist = CELL * 0.51;
        for (let e = 0; e < EDGES; e++) {
          const [c, r] = origin(e), h = horizontal(e);
          const d = Math.hypot(pt.x - x0 - (c + (h ? 0.5 : 0)) * CELL, pt.y - y0 - (r + (h ? 0 : 0.5)) * CELL);
          if (d < dist) { dist = d; near = e; }
        }
        return near !== null && s.lines[near] < 0 ? near : null;
      },
      draw(g, s, ui) {
        rounded(g, x0 - 14, y0 - 14, SIZE + 28, SIZE + 28, 20, COLORS.board);
        s.boxes.forEach((q, i) => {
          if (q >= 0) rounded(g, x0 + (i % N) * CELL + 9, y0 + Math.floor(i / N) * CELL + 9, CELL - 18, CELL - 18, 6, COLORS.fg[q]);
        });
        g.lineWidth = 8; g.lineCap = 'butt';
        for (let e = 0; e < EDGES; e++) {
          const [c, r] = origin(e), h = horizontal(e), q = s.lines[e];
          g.strokeStyle = q >= 0 ? COLORS.fg[q] : e === ui.hint ? COLORS.hint : COLORS.board2;
          g.lineWidth = q >= 0 || e === ui.hint ? 9 : 4;
          g.beginPath();
          g.moveTo(x0 + c * CELL, y0 + r * CELL);
          g.lineTo(x0 + (c + (h ? 1 : 0)) * CELL, y0 + (r + (h ? 0 : 1)) * CELL);
          g.stroke();
        }
        for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) {
          disc(g, x0 + c * CELL, y0 + r * CELL, 8, COLORS.board);
          disc(g, x0 + c * CELL, y0 + r * CELL, 6.5, COLORS.grey);
        }
      },
    });
  },
};
