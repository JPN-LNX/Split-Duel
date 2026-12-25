import { W, COLORS, disc, rounded } from '../engine.js';
import { boardGame } from './board.js';
import { G, N, X, WALLS, route, upright } from './murs-logic.js';

const CELL = 45, SIZE = N * CELL, THICK = 9, MORE = 3;

export default {
  id: 'murs', name: 'Murs', target: 2,
  rules: 'Atteins l’autre bord. À ton tour, avance d’une case, ou touche deux fois entre les cases pour poser un mur. 2 manches gagnantes.',
  childHelp: `Enfant : ${MORE} murs de plus, et ton chemin est montré. Tu as 5 indices et 3 coups à reprendre.`,
  icon: (f, b, a) => `<rect x="-50" y="-5" width="68" height="13" rx="6.5" fill="${f}"/><rect x="24" y="-50" width="13" height="58" rx="6.5" fill="${f}"/><path d="M-20 34H37V24" fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 13"/><circle cx="-34" cy="34" r="16" fill="${a}"/><circle cx="-14" cy="-32" r="16" fill="${f}"/>`,
  create(m) {
    const x0 = (W - SIZE) / 2, y0 = (m.h - SIZE) / 2;
    const xy = i => [x0 + (i % N + 0.5) * CELL, y0 + (Math.floor(i / N) + 0.5) * CELL];
    const node = i => [x0 + (i % X + 1) * CELL, y0 + (Math.floor(i / X) + 1) * CELL];
    const walls = [0, 1].map(p => WALLS + (m.isChild(p) ? MORE : 0));
    let ghost = null; // mur montré avant d'être posé : { wall, up, ok }

    function bar(g, i, up, color, thick = THICK) {
      const [x, y] = node(i), long = CELL * 2 - 8;
      if (up) rounded(g, x - thick / 2, y - long / 2, thick, long, thick / 2, color);
      else rounded(g, x - long / 2, y - thick / 2, long, thick, thick / 2, color);
    }
    /** Mur le plus proche du doigt. */
    function nearest(px, py) {
      const line = v => Math.max(1, Math.min(X, Math.round(v / CELL)));
      const c = line(px), r = line(py);
      return { wall: (r - 1) * X + c - 1, up: Math.abs(px - c * CELL) < Math.abs(py - r * CELL) };
    }
    /** Le doigt est-il sur le mur montré ? */
    function on(q, px, py) {
      const [x, y] = node(q.wall), dx = Math.abs(px + x0 - x), dy = Math.abs(py + y0 - y);
      return q.up ? dx < 17 && dy < CELL : dy < 17 && dx < CELL;
    }

    return boardGame(m, {
      G, half: SIZE / 2 + 6, hints: 5, undos: 3, depth: 2,
      // Par erreur, il avance de travers plus souvent qu'il ne gaspille un mur.
      casual: s => (Math.random() < 0.75 ? G.steps(s).map(to => ({ to })) : G.moves(s)),
      init: (_, turn) => G.initial(turn, walls),
      info(s, p) {
        if (ghost && p === s.turn) return ghost.ok ? 'Touche encore' : 'Mur impossible';
        return `${s.left[p]} mur${s.left[p] > 1 ? 's' : ''}`;
      },
      pick(s, pt, ui) {
        const px = pt.x - x0, py = pt.y - y0, old = ui.ghost;
        ui.ghost = null;
        if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) return null;
        if (old?.ok && on(old, px, py)) return { wall: old.wall, up: old.up };
        const to = Math.floor(py / CELL) * N + Math.floor(px / CELL);
        const inside = [px, py].every(v => v % CELL > 8 && v % CELL < CELL - 8);
        if (inside && G.steps(s).includes(to)) return { to };
        const q = nearest(px, py);
        ui.ghost = { ...q, ok: G.allowed(s, q.wall, q.up) };
        m.sfx('tick');
        return null;
      },
      draw(g, s, ui) {
        ghost = ui.ghost;
        rounded(g, x0 - 5, y0 - 5, SIZE + 10, SIZE + 10, 12, COLORS.board2);
        const over = G.winner(s) !== undefined, steps = over ? [] : G.steps(s);
        for (let i = 0; i < N * N; i++) {
          const [x, y] = xy(i), half = CELL / 2 - 3;
          rounded(g, x - half, y - half, half * 2, half * 2, 8, i === ui.hint?.to ? COLORS.hint : COLORS.board);
          // Le bord à atteindre porte la couleur du joueur qui le vise.
          const p = i < N ? 0 : i >= N * X ? 1 : -1;
          if (p >= 0) { g.globalAlpha = 0.22; rounded(g, x - half, y - half, half * 2, half * 2, 8, COLORS.fg[p]); g.globalAlpha = 1; }
        }
        if (!over) for (const p of [0, 1]) if (m.isChild(p)) for (const i of route(s.w, s.at[p], p).slice(1)) disc(g, ...xy(i), 3.5, COLORS.fg[p]);
        for (const i of steps) {
          g.beginPath(); g.arc(...xy(i), 11, 0, 7);
          g.lineWidth = 3; g.strokeStyle = COLORS.accent; g.stroke();
        }
        s.w.forEach((q, i) => {
          if (!q) return;
          bar(g, i, upright(q), COLORS.fg[(q - 1) % 2]);
          if (ui.last?.wall === i) disc(g, ...node(i), 3, COLORS.accent);
        });
        if (ui.hint?.wall !== undefined) bar(g, ui.hint.wall, ui.hint.up, COLORS.hint);
        if (ghost) {
          g.globalAlpha = ghost.ok ? 0.75 : 0.5;
          bar(g, ghost.wall, ghost.up, ghost.ok ? COLORS.accent : COLORS.grey, THICK + 2);
          g.globalAlpha = 1;
        }
        s.at.forEach((i, p) => {
          disc(g, ...xy(i), 15, COLORS.fg[p]);
          disc(g, ...xy(i), 6, COLORS.accent);
        });
      },
    });
  },
};
