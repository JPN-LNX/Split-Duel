// Échecs, règles complètes : roque, prise en passant, promotion au choix, mat, pat et parties nulles.
// Case : 0 vide, sinon le type de pièce, plus 8 pour le joueur 1. Le joueur 0 est en bas et monte.
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
export const owner = q => (q ? q >> 3 : -1);
export const type = q => q & 7;
const VALUE = [0, 100, 310, 325, 500, 900, 20000];
const LINES = [[-1, 0], [1, 0], [0, -1], [0, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const AROUND = [...LINES, ...DIAG];
const JUMPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const SLIDES = { [B]: DIAG, [R]: LINES, [Q]: AROUND };
const CORNERS = [0, 7, 56, 63];

const at = (r, c) => (r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1);
const step = (i, [dr, dc]) => at((i >> 3) + dr, (i & 7) + dc);
const forward = p => (p ? 1 : -1);

/** Valeur de la plus petite pièce du joueur `by` qui vise la case i, 0 si aucune. */
export function threat(b, i, by) {
  let min = Infinity;
  const see = (to, ok) => {
    if (to >= 0 && owner(b[to]) === by && ok(type(b[to]))) min = Math.min(min, VALUE[type(b[to])]);
  };
  for (const dc of [-1, 1]) see(step(i, [-forward(by), dc]), t => t === P);
  for (const d of JUMPS) see(step(i, d), t => t === N);
  for (const d of AROUND) {
    let to = step(i, d);
    see(to, t => t === K);
    while (to >= 0 && !b[to]) to = step(to, d);
    see(to, t => SLIDES[t]?.includes(d));
  }
  return min === Infinity ? 0 : min;
}

/** Déplacements d'une pièce, sans vérifier que son roi reste à l'abri. */
function reach(b, i, ep, capturesOnly) {
  const p = owner(b[i]), t = type(b[i]), out = [];
  const add = (to, extra) => out.push({ from: i, to, ...extra });
  if (t === P) {
    const pawn = (to, extra) => {
      if (to >> 3 === (p ? 7 : 0)) for (const promo of [Q, N, R, B]) add(to, { promo });
      else add(to, extra);
    };
    for (const dc of [-1, 1]) {
      const to = step(i, [forward(p), dc]);
      if (to < 0) continue;
      if (owner(b[to]) === 1 - p) pawn(to);
      else if (to === ep) add(to, { ep: true });
    }
    const one = step(i, [forward(p), 0]);
    if (!capturesOnly && one >= 0 && !b[one]) {
      pawn(one);
      const two = step(one, [forward(p), 0]);
      if (i >> 3 === (p ? 1 : 6) && !b[two]) add(two);
    }
    return out;
  }
  for (const d of t === N ? JUMPS : SLIDES[t] ?? AROUND) {
    for (let to = step(i, d); to >= 0; to = step(to, d)) {
      if (b[to] ? owner(b[to]) === 1 - p : !capturesOnly) add(to);
      if (b[to] || !SLIDES[t]) break;
    }
  }
  return out;
}

function castles(s, k) {
  const { b, turn: p } = s, out = [];
  for (const rook of s.castle) {
    if (rook >> 3 !== k >> 3 || threat(b, k, 1 - p)) continue;
    const d = Math.sign(rook - k);
    let free = true;
    for (let i = k + d; i !== rook; i += d) free &&= !b[i];
    if (free && [1, 2].every(n => !threat(b, k + d * n, 1 - p))) out.push({ from: k, to: k + 2 * d, rook });
  }
  return out;
}

/** Échiquier après un coup. */
function apply(b, { from, to, ep, promo, rook }) {
  const n = [...b], p = owner(b[from]);
  n[to] = promo ? promo + 8 * p : b[from];
  n[from] = 0;
  if (ep) n[to - 8 * forward(p)] = 0;
  if (rook !== undefined) { n[(from + to) / 2] = b[rook]; n[rook] = 0; }
  return n;
}

const kingOf = (b, p) => b.indexOf(K + 8 * p);
const same = (s, q) => s.turn === q.turn && s.ep === q.ep && s.castle.length === q.castle.length && s.b.every((v, i) => v === q.b[i]);

/** Trop peu de pièces pour faire mat : rois seuls, une pièce légère, ou fous de même couleur de case. */
function bare(b) {
  const left = [];
  for (let i = 0; i < 64; i++) if (b[i] && type(b[i]) !== K) left.push(i);
  if (left.length < 2) return left.every(i => type(b[i]) === N || type(b[i]) === B);
  const shade = i => ((i >> 3) + i) % 2;
  return left.every(i => type(b[i]) === B && shade(i) === shade(left[0]));
}

function material(b, p) {
  let v = 0;
  for (let i = 0; i < 64; i++) {
    if (!b[i]) continue;
    const o = owner(b[i]), t = type(b[i]), r = i >> 3, c = i & 7;
    const centre = 7 - Math.abs(r - 3.5) - Math.abs(c - 3.5); // 0 dans un coin, 6 au milieu
    const advance = o ? r : 7 - r;
    const place = t === P ? advance * 5 + centre * 3 : t === K ? -centre * 5 : t === N || t === B ? centre * 6 : centre * 2;
    v += (o === p ? 1 : -1) * ((t === K ? 0 : VALUE[t]) + place);
  }
  return v;
}

/** Poursuit les prises jusqu'au calme, pour ne pas juger la position au milieu d'un échange. */
function settle(b, p, alpha, beta, depth) {
  const v = material(b, p);
  if (v >= beta || !depth) return v;
  alpha = Math.max(alpha, v);
  const takes = [];
  for (let i = 0; i < 64; i++) if (owner(b[i]) === p) takes.push(...reach(b, i, -1, true));
  const gain = m => VALUE[type(b[m.to])] * 10 - VALUE[type(b[m.from])];
  takes.sort((x, y) => gain(y) - gain(x));
  for (const m of takes) {
    if (type(b[m.to]) === K) return 9000;
    alpha = Math.max(alpha, -settle(apply(b, m), 1 - p, -beta, -alpha, depth - 1));
    if (alpha >= beta) break;
  }
  return alpha;
}

export const G = {
  /** Le premier à jouer a sa dame à gauche de son roi. noQueen[p] : le joueur p commence sans dame. */
  initial(turn, noQueen = [false, false]) {
    const row = turn ? [R, N, B, K, Q, B, N, R] : [R, N, B, Q, K, B, N, R];
    const b = Array(64).fill(0);
    row.forEach((t, c) => {
      b[c] = t === Q && noQueen[1] ? 0 : t + 8;
      b[8 + c] = P + 8;
      b[48 + c] = P;
      b[56 + c] = t === Q && noQueen[0] ? 0 : t;
    });
    return { b, turn, castle: CORNERS, ep: -1, quiet: 0, prev: null };
  },
  check: (s, p = s.turn) => threat(s.b, kingOf(s.b, p), 1 - p) > 0,
  moves(s) {
    if (s.list) return s.list;
    const { b, turn: p } = s, all = [];
    for (let i = 0; i < 64; i++) if (owner(b[i]) === p) all.push(...reach(b, i, s.ep));
    all.push(...castles(s, kingOf(b, p)));
    const legal = all.filter(m => { const n = apply(b, m); return !threat(n, kingOf(n, p), 1 - p); });
    // Les prises d'abord : la recherche des indices va plus vite.
    const gain = m => (b[m.to] ? VALUE[type(b[m.to])] * 10 - VALUE[type(b[m.from])] : 0) + (m.promo === Q ? 5000 : 0);
    s.list = legal.sort((x, y) => gain(y) - gain(x));
    return s.list;
  },
  play(s, m) {
    const { b, turn: p } = s, pawn = type(b[m.from]) === P;
    const n = apply(b, m), quiet = b[m.to] || pawn ? 0 : s.quiet + 1;
    let castle = s.castle.filter(i => i !== m.from && i !== m.to);
    if (type(b[m.from]) === K) castle = castle.filter(i => i >> 3 !== (p ? 0 : 7));
    let ep = -1;
    // Notée seulement si un pion adverse est à côté, sinon elle ne change rien à la position.
    if (pawn && Math.abs(m.to - m.from) === 16 && [-1, 1].some(dc => n[step(m.to, [0, dc])] === P + 8 * (1 - p))) ep = (m.from + m.to) / 2;
    return { b: n, turn: 1 - p, castle, ep, quiet, prev: quiet ? s : null };
  },
  /** Raison d'une partie nulle, ou null. */
  drawn(s) {
    if (!G.moves(s).length) return G.check(s) ? null : 'Pat';
    if (bare(s.b)) return 'Plus assez de pièces';
    if (s.quiet >= 100) return '50 coups sans prise';
    let seen = 1;
    if (s.quiet >= 8) for (let q = s.prev; q; q = q.prev) if (same(s, q)) seen++;
    return seen >= 3 ? '3 fois la même position' : null;
  },
  winner(s) {
    if (G.drawn(s)) return null;
    return G.moves(s).length ? undefined : 1 - s.turn;
  },
  score: (s, p) => (p === s.turn ? 1 : -1) * settle(s.b, s.turn, -Infinity, Infinity, 4),
  /** Pièces du joueur p que l'autre peut prendre en y gagnant. */
  danger(s, p) {
    const out = [];
    s.b.forEach((q, i) => {
      if (owner(q) !== p || type(q) === K) return;
      const v = threat(s.b, i, 1 - p);
      if (v && (v < VALUE[type(q)] || !threat(s.b, i, p))) out.push(i);
    });
    return out;
  },
};
