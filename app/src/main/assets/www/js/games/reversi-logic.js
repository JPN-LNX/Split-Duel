// Reversi sur 64 cases. Case : -1 vide, sinon le joueur.
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const CORNERS = [0, 7, 56, 63];

function flips(b, i, p) {
  if (b[i] >= 0) return [];
  const out = [];
  for (const [dr, dc] of DIRS) {
    const run = [];
    for (let r = (i >> 3) + dr, c = (i & 7) + dc; r >= 0 && r < 8 && c >= 0 && c < 8; r += dr, c += dc) {
      const q = b[r * 8 + c];
      if (q === 1 - p) run.push(r * 8 + c);
      else { if (q === p) out.push(...run); break; }
    }
  }
  return out;
}
const legal = (b, p) => b.flatMap((q, i) => (q < 0 && flips(b, i, p).length ? [i] : []));

export const G = {
  /** gifts : cases offertes à un joueur, sous la forme [case, joueur]. */
  initial(turn, gifts = []) {
    const b = Array(64).fill(-1);
    b[27] = b[36] = 1; b[28] = b[35] = 0;
    for (const [i, p] of gifts) b[i] = p;
    return { b, turn, passed: false, over: false };
  },
  flips: (s, i) => flips(s.b, i, s.turn),
  count: (s, p) => s.b.filter(q => q === p).length,
  moves: s => (s.over ? [] : (s.list ??= legal(s.b, s.turn))),
  play(s, i) {
    const b = [...s.b], p = s.turn;
    for (const j of flips(b, i, p)) b[j] = p;
    b[i] = p;
    // Sans coup possible, l'autre passe son tour ; si personne ne peut jouer, c'est fini.
    const other = legal(b, 1 - p);
    if (other.length) return { b, turn: 1 - p, passed: false, over: false, list: other };
    const mine = legal(b, p);
    return { b, turn: p, passed: mine.length > 0, over: !mine.length, list: mine };
  },
  winner(s) {
    if (!s.over) return undefined;
    const d = G.count(s, 0) - G.count(s, 1);
    return d === 0 ? null : d > 0 ? 0 : 1;
  },
  score(s, p) {
    let v = (G.moves(s).length) * (s.turn === p ? 2 : -2);
    s.b.forEach((q, i) => { if (q >= 0) v += (q === p ? 1 : -1) * (CORNERS.includes(i) ? 40 : 1); });
    return v;
  },
};
