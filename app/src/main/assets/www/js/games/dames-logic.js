// Dames sur 64 cases. Prise obligatoire, en avant comme en arrière ; la dame se déplace à distance.
// Case : 0 vide, 1 et 2 pions des joueurs 0 et 1, 3 et 4 leurs dames.
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
export const owner = q => (q ? (q - 1) % 2 : -1);
export const isKing = q => q > 2;
const step = (i, [dr, dc], n = 1) => {
  const r = (i >> 3) + dr * n, c = (i & 7) + dc * n;
  return r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1;
};

function captures(b, i) {
  const p = owner(b[i]), out = [];
  for (const d of DIAG) {
    let n = 1;
    if (isKing(b[i])) while (step(i, d, n) >= 0 && !b[step(i, d, n)]) n++;
    const cap = step(i, d, n);
    if (cap < 0 || owner(b[cap]) !== 1 - p) continue;
    for (let k = n + 1; ; k++) {
      const to = step(i, d, k);
      if (to < 0 || b[to]) break;
      out.push({ from: i, to, cap });
      if (!isKing(b[i])) break;
    }
  }
  return out;
}
function slides(b, i) {
  const p = owner(b[i]), out = [];
  for (const d of DIAG) {
    if (!isKing(b[i]) && d[0] !== (p ? 1 : -1)) continue;
    for (let n = 1; ; n++) {
      const to = step(i, d, n);
      if (to < 0 || b[to]) break;
      out.push({ from: i, to, cap: -1 });
      if (!isKing(b[i])) break;
    }
  }
  return out;
}

export const G = {
  /** fewer[p] : pions retirés au joueur p. */
  initial(turn, fewer = [0, 0]) {
    const b = Array(64).fill(0);
    for (let i = 0; i < 64; i++) if (((i >> 3) + i) % 2) b[i] = i < 24 ? 2 : i >= 40 ? 1 : 0;
    const back = [[58, 60, 62], [5, 3, 1]];
    for (const p of [0, 1]) for (const i of back[p].slice(0, fewer[p])) b[i] = 0;
    return { b, turn, chain: -1, quiet: 0 };
  },
  count: (s, p) => s.b.filter(q => owner(q) === p).length,
  moves(s) {
    if (s.list) return s.list;
    const mine = s.chain >= 0 ? [s.chain] : s.b.flatMap((q, i) => (owner(q) === s.turn ? [i] : []));
    const caps = mine.flatMap(i => captures(s.b, i));
    s.list = caps.length ? caps : mine.flatMap(i => slides(s.b, i));
    return s.list;
  },
  play(s, { from, to, cap }) {
    const b = [...s.b], p = s.turn, man = !isKing(b[from]);
    b[to] = b[from]; b[from] = 0;
    if (cap >= 0) {
      b[cap] = 0;
      if (captures(b, to).length) return { b, turn: p, chain: to, quiet: 0 }; // la rafle continue
    }
    if (man && (p ? to >= 56 : to < 8)) b[to] += 2;
    return { b, turn: 1 - p, chain: -1, quiet: cap >= 0 || man ? 0 : s.quiet + 1 };
  },
  winner(s) {
    if (!G.moves(s).length) return 1 - s.turn;
    return s.quiet >= 30 ? null : undefined;
  },
  score(s, p) {
    let v = 0;
    s.b.forEach((q, i) => {
      if (!q) return;
      const o = owner(q), advance = o ? i >> 3 : 7 - (i >> 3);
      v += (o === p ? 1 : -1) * (isKing(q) ? 35 : 10 + advance * 0.5);
    });
    return v;
  },
};
