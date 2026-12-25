import { W, COLORS, disc, rounded } from '../engine.js';
import { boardGame } from './board.js';
import { G, P, N, B, R, Q, K, owner, type } from './echecs-logic.js';

const CELL = 40, SIZE = 8 * CELL;

// Silhouettes dans un carré de 100, centrées : [corps, touche de couleur].
const BASE = 'M-24 29H24Q31 29 31 36.5T24 44H-24Q-31 44-31 36.5T-24 29Z';
const ball = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const SHAPES = {
  [P]: [`${ball(0, -14, 14)}M-8-4H8Q9 16 20 30H-20Q-9 16-8-4Z`, ''],
  [N]: ['M-19 30Q-17 13-1 2Q-10 3-16 8Q-23 14-29 8Q-34 2-27-7L-15-26-13-42 0-32Q28-28 26 4Q25 18 20 30Z', ball(-8, -16, 4)],
  [B]: ['M0-34C20-18 22-2 11 9L17 30H-17L-11 9C-22-2-20-18 0-34Z', `${ball(0, -39, 6.5)}M-2.5-19h5v6h6v5h-6v6h-5v-6h-6v-5h6Z`],
  [R]: ['M-25-38h12v9h8v-9h10v9h8v-9h12v20q0 6-6 6h-3l4 42h-40l4-42h-3q-6 0-6-6Z', ''],
  [Q]: ['M-31-22L-17-3-12-30 0-6 12-30 17-3 31-22 21 30H-21Z', [[-31, -25], [-12, -34], [12, -34], [31, -25]].map(([x, y]) => ball(x, y, 6)).join('')],
  [K]: ['M0-17C10-30 35-24 28-3Q23 12 19 30H-19Q-23 12-28-3C-35-24-10-30 0-17Z', 'M-4-47h8v7h7v8h-7v11h-8v-11h-7v-8h7Z'],
};
const paths = {};
const path = d => (paths[d] ??= new Path2D(d));

/** Une pièce, tournée vers son joueur, sauf contre le téléphone. */
function piece(g, q, x, y, flip, size = 0.38) {
  const p = owner(q), [body, touch] = SHAPES[type(q)];
  const put = (dy, a, b) => {
    g.save();
    g.translate(x, y + dy); g.scale(size, size);
    if (p && flip) g.rotate(Math.PI);
    g.fillStyle = a; g.fill(path(body)); g.fill(path(BASE));
    if (touch) { g.fillStyle = b; g.fill(path(touch)); }
    g.restore();
  };
  put(2, COLORS.shade, COLORS.shade);
  put(0, COLORS.fg[p], COLORS.accent);
}

export default {
  id: 'echecs', name: 'Échecs', target: 1,
  rules: 'Touche une pièce, puis sa case d’arrivée. Mets le roi de l’autre échec et mat.',
  childHelp: 'Enfant : l’adulte joue sans sa dame. Tes pièces en danger sont signalées. Tu as 5 indices et 3 coups à reprendre.',
  icon: (f, b, a) => `<g transform="translate(-24 0) scale(1.05)"><path d="${SHAPES[K][0]}${BASE}" fill="${f}"/><path d="${SHAPES[K][1]}" fill="${a}"/></g><g transform="translate(31 10) scale(.82)"><path d="${SHAPES[N][0]}${BASE}" fill="${a}"/><path d="${SHAPES[N][1]}" fill="${b}"/></g>`,
  create(m) {
    const x0 = (W - SIZE) / 2, y0 = (m.h - SIZE) / 2;
    const noQueen = [0, 1].map(p => !m.isChild(p) && m.isChild(1 - p));
    const corner = i => [x0 + (i & 7) * CELL, y0 + (i >> 3) * CELL];
    const xy = i => corner(i).map(v => v + CELL / 2);
    // Choix de la promotion : quatre cases de la colonne, depuis la case d'arrivée.
    const choices = (s, ui) => G.moves(s).filter(q => q.from === ui.promo?.from && q.to === ui.promo.to)
      .map((mv, n) => ({ mv, i: mv.to + n * (s.turn ? -8 : 8) }));
    return boardGame(m, {
      G, half: SIZE / 2 + 2, hints: 5, undos: 3, depth: 2, pause: 2,
      init: (_, turn) => G.initial(turn, noQueen),
      info(s, p) {
        const draw = G.drawn(s);
        if (draw) return draw;
        if (!G.check(s)) return '';
        return G.moves(s).length ? (p === s.turn ? 'Échec !' : '') : 'Échec et mat !';
      },
      pick(s, pt, ui) {
        const c = Math.floor((pt.x - x0) / CELL), r = Math.floor((pt.y - y0) / CELL);
        const i = c < 0 || c > 7 || r < 0 || r > 7 ? -1 : r * 8 + c;
        if (ui.promo) {
          const mv = choices(s, ui).find(q => q.i === i)?.mv;
          ui.promo = ui.selected = null;
          return mv ?? null;
        }
        const list = G.moves(s).filter(q => q.from === ui.selected && q.to === i);
        if (list.length > 1) { ui.promo = list[0]; return null; }
        if (list.length) return list[0];
        ui.selected = i >= 0 && i !== ui.selected && owner(s.b[i]) === s.turn ? i : null;
        return null;
      },
      draw(g, s, ui) {
        rounded(g, x0 - 4, y0 - 4, SIZE + 8, SIZE + 8, 8, COLORS.board2);
        const checked = G.check(s) ? s.b.indexOf(K + 8 * s.turn) : -1;
        for (let i = 0; i < 64; i++) {
          const [x, y] = corner(i);
          const paint = color => { g.fillStyle = color; g.fillRect(x, y, CELL, CELL); };
          if (((i >> 3) + i) % 2 === 0) paint(COLORS.board);
          if (ui.last && (i === ui.last.from || i === ui.last.to)) { g.globalAlpha = 0.45; paint(COLORS.hint); g.globalAlpha = 1; }
          if (i === ui.selected || (ui.hint && (i === ui.hint.from || i === ui.hint.to))) paint(COLORS.hint);
          if (i === checked) disc(g, ...xy(i), 19, COLORS.accent);
        }
        const targets = new Set(G.moves(s).filter(q => q.from === ui.selected).map(q => q.to));
        for (const i of targets) if (s.b[i]) rounded(g, ...corner(i).map(v => v + 1), CELL - 2, CELL - 2, 10, COLORS.hint);
        s.b.forEach((q, i) => { if (q) piece(g, q, ...xy(i), !m.bot); });
        for (const i of targets) if (!s.b[i]) disc(g, ...xy(i), 7, COLORS.accent);
        for (const p of [0, 1]) if (m.isChild(p)) for (const i of G.danger(s, p)) {
          const [x, y] = xy(i), d = p ? -1 : 1;
          g.save();
          g.translate(x + 13 * d, y - 13 * d);
          if (p) g.rotate(Math.PI);
          disc(g, 0, 0, 7, COLORS.accent);
          m.text('!', 0, 0.5, 12, COLORS.dark);
          g.restore();
        }
        if (!ui.promo) return;
        const list = choices(s, ui), [x, y] = corner(Math.min(...list.map(q => q.i)));
        rounded(g, x - 5, y - 5, CELL + 10, CELL * 4 + 10, 12, COLORS.accent);
        rounded(g, x - 2, y - 2, CELL + 4, CELL * 4 + 4, 10, COLORS.board);
        for (const { mv, i } of list) piece(g, mv.promo + 8 * s.turn, ...xy(i), !m.bot);
      },
    });
  },
};
