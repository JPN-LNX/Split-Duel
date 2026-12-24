// Points et carrés, sur N × N carrés. Les traits horizontaux sont numérotés d'abord, puis les verticaux.
export const N = 5;
const H = (N + 1) * N;
export const EDGES = 2 * H;
export const horizontal = e => e < H;
/** Case (colonne, ligne) du point de départ du trait. */
export const origin = e => (e < H ? [e % N, Math.floor(e / N)] : [(e - H) % (N + 1), Math.floor((e - H) / (N + 1))]);
const sides = Array.from({ length: N * N }, (_, i) => {
  const c = i % N, r = Math.floor(i / N);
  return [r * N + c, (r + 1) * N + c, H + r * (N + 1) + c, H + r * (N + 1) + c + 1];
});
const around = Array.from({ length: EDGES }, (_, e) => sides.flatMap((q, i) => (q.includes(e) ? [i] : [])));
const drawn = (lines, i) => sides[i].filter(e => lines[e] >= 0).length;

export const G = {
  /** bonus[p] : carrés d'avance du joueur p. */
  initial: (turn, bonus = [0, 0]) => ({ lines: Array(EDGES).fill(-1), boxes: Array(N * N).fill(-1), bonus, turn }),
  count: (s, p) => s.boxes.filter(q => q === p).length + s.bonus[p],
  moves(s) {
    const all = s.lines.flatMap((q, e) => (q < 0 ? [e] : []));
    // D'abord ce qui ferme un carré, puis ce qui n'en offre pas.
    const rank = e => Math.min(...around[e].map(i => [2, 1, 3, 0][drawn(s.lines, i)]));
    const worst = e => (around[e].some(i => drawn(s.lines, i) === 2) ? 1 : 0);
    return all.map(e => [rank(e) === 0 ? -1 : worst(e), e]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  },
  play(s, e) {
    const lines = [...s.lines], boxes = [...s.boxes];
    lines[e] = s.turn;
    let closed = false;
    for (const i of around[e]) if (drawn(lines, i) === 4) { boxes[i] = s.turn; closed = true; }
    return { ...s, lines, boxes, turn: closed ? s.turn : 1 - s.turn };
  },
  winner(s) {
    if (s.lines.includes(-1)) return undefined;
    const d = G.count(s, 0) - G.count(s, 1);
    return d === 0 ? null : d > 0 ? 0 : 1;
  },
  score(s, p) {
    const open = s.boxes.filter((_, i) => drawn(s.lines, i) === 3).length;
    return (G.count(s, p) - G.count(s, 1 - p)) * 10 + (s.turn === p ? 6 : -6) * open;
  },
};
