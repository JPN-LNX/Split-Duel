import { W, COLORS, rounded } from '../engine.js';
import { boardGame } from './board.js';
import { mark } from './marks.js';
import { G, COLS, HUES } from './territoires-logic.js';

const CELL = 32, X0 = (W - COLS * CELL) / 2, BTN = 48, STEP = BTN + 6;
const btnX = k => W / 2 - (HUES * STEP - 6) / 2 + k * STEP;
const paint = k => COLORS.tones[k] ?? COLORS.wall;

export default {
  id: 'territoires', name: 'Bataille de territoires', target: 2,
  rules: 'Choisis une couleur : ton territoire avale les cases voisines de cette couleur. Prends plus de la moitié de la grille. 2 manches gagnantes.',
  childHelp: 'Enfant : tu pars avec un territoire plus grand. Tu as 5 indices et 3 coups à reprendre.',
  icon: (f, b, a) => `<path d="M-50 50V-12a8 8 0 0 1 8-8h22v22h24v24h24v24z" fill="${f}"/><path d="M50-50v62h-18V-4H10v-22h-24v-24z" fill="${a}"/><rect x="-48" y="-48" width="22" height="22" rx="5" fill="${a}" opacity=".5"/><rect x="33" y="30" width="18" height="20" rx="5" fill="${f}" opacity=".5"/>`,
  create(m) {
    const rows = Math.max(8, Math.min(12, Math.floor((m.h / 2 - 190) / CELL) * 2)), half = rows * CELL / 2;
    const y0 = m.h / 2 - half, by = half + 122;
    const wide = [0, 1].map(p => m.isChild(p));
    return boardGame(m, {
      G, half, hints: 5, undos: 3, depth: 4,
      init: (_, turn) => G.initial(turn, rows, wide),
      info: (s, p) => `${G.count(s, p)} cases`,
      pick(s, pt) {
        const q = m.toSide(s.turn, pt);
        if (q.y < by - 4 || q.y > by + BTN + 6) return null;
        return G.moves(s).find(k => q.x >= btnX(k) - 3 && q.x <= btnX(k) + BTN + 3) ?? null;
      },
      draw(g, s, ui) {
        rounded(g, X0 - 5, y0 - 5, COLS * CELL + 10, rows * CELL + 10, 10, COLORS.board);
        s.b.forEach((k, i) => {
          const c = i % COLS, r = Math.floor(i / COLS), x = X0 + c * CELL, y = y0 + r * CELL;
          g.fillStyle = paint(k);
          if (s.own[i] < 0) {
            g.beginPath(); g.roundRect(x + 4, y + 4, CELL - 8, CELL - 8, 7); g.fill();
            mark(g, x + CELL / 2, y + CELL / 2, 0.75, k, COLORS.board);
            return;
          }
          // Un territoire est d'un seul bloc, avec un liseré blanc ou sombre là où il s'arrête.
          const mine = to => s.own[to] === s.own[i];
          const l = c > 0 && mine(i - 1), t = r > 0 && mine(i - COLS), e = c < COLS - 1 && mine(i + 1), d = r < rows - 1 && mine(i + COLS);
          g.fillRect(x + (l ? -0.5 : 1.5), y + (t ? -0.5 : 1.5), CELL - (l ? -0.5 : 1.5) - (e ? -0.5 : 1.5), CELL - (t ? -0.5 : 1.5) - (d ? -0.5 : 1.5));
        });
        // Au coin de départ, le signe de la couleur, comme sur les boutons.
        for (const p of [0, 1]) mark(g, p ? X0 + (COLS - 0.5) * CELL : X0 + CELL / 2, p ? y0 + CELL / 2 : y0 + (rows - 0.5) * CELL, 1, G.hue(s, p), COLORS.board);
        if (m.phase !== 'play') return;
        const ok = G.moves(s);
        for (const p of m.seats) m.side(p, () => {
          const mine = s.turn === p && G.winner(s) === undefined;
          for (let k = 0; k < HUES; k++) {
            const x = btnX(k), can = ok.includes(k);
            if (mine && ui.hint === k) rounded(g, x - 5, by - 5, BTN + 10, BTN + 10, 17, COLORS.accent);
            const n = can ? BTN : BTN * 0.55, o = (BTN - n) / 2;
            g.globalAlpha = mine && can ? 1 : 0.3;
            if (mine && ui.hint === k) rounded(g, x - 2, by - 2, BTN + 4, BTN + 4, 15, COLORS.bg[p]);
            rounded(g, x + o, by + o, n, n, 13 * n / BTN, paint(k));
            mark(g, x + BTN / 2, by + BTN / 2, 1.4 * n / BTN, k, COLORS.board);
            g.globalAlpha = 1;
          }
        });
      },
    });
  },
};
