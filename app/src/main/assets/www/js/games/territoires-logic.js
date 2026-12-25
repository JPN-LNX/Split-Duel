// Bataille de territoires : choisir une couleur repeint son territoire et absorbe les cases voisines de cette couleur.
export const COLS = 10, HUES = 6;

export const G = {
  /** Grille équitable : chaque case a sa jumelle à l'opposé, avec les couleurs échangées deux par deux. wide[p] : grand départ. */
  initial(turn, rows, wide = [false, false], rnd = Math.random) {
    const size = COLS * rows, c = Array(size), own = Array(size).fill(-1);
    for (let i = 0; i < size / 2; i++) { c[i] = Math.floor(rnd() * HUES); c[size - 1 - i] = c[i] ^ 1; }
    const s = { b: c, own, turn, idle: 0, cols: COLS, rows };
    for (const p of [0, 1]) {
      const home = p ? COLS - 1 : size - COLS; // en bas à gauche, en haut à droite
      s.b[home] = p;
      own[home] = p;
      if (wide[p]) for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) {
        const i = home + (p ? r * COLS - k : k - r * COLS);
        s.b[i] = p; own[i] = p;
      }
    }
    for (const p of [0, 1]) grow(s, p, p);
    return s;
  },
  hue: (s, p) => s.b[s.own.indexOf(p)],
  count: (s, p) => s.own.reduce((n, o) => n + (o === p), 0),
  /** Toutes les couleurs, sauf celles des deux territoires. */
  moves(s) {
    const a = G.hue(s, 0), b = G.hue(s, 1);
    return Array.from({ length: HUES }, (_, k) => k).filter(k => k !== a && k !== b);
  },
  play(s, k) {
    const n = { ...s, b: [...s.b], own: [...s.own], turn: 1 - s.turn };
    n.idle = grow(n, s.turn, k) ? 0 : s.idle + 1;
    return n;
  },
  winner(s) {
    const [a, b] = [0, 1].map(p => G.count(s, p)), all = s.b.length;
    if (Math.max(a, b) * 2 <= all && a + b < all && s.idle < 8) return undefined;
    return a === b ? null : a > b ? 0 : 1;
  },
  score: (s, p) => G.count(s, p) - G.count(s, 1 - p),
};

/** Repeint le territoire de p et l'étend. Renvoie le nombre de cases gagnées. */
function grow(s, p, k) {
  const queue = [];
  let won = 0;
  s.own.forEach((o, i) => { if (o === p) { s.b[i] = k; queue.push(i); } });
  while (queue.length) {
    const i = queue.pop(), c = i % COLS;
    for (const [to, ok] of [[i - COLS, true], [i + COLS, true], [i - 1, c > 0], [i + 1, c < COLS - 1]]) {
      if (!ok || s.own[to] !== -1 || s.b[to] !== k) continue;
      s.own[to] = p; won++; queue.push(to);
    }
  }
  return won;
}
