// Murs : traverser un plateau de 7 × 7 cases, ou poser un mur de deux cases pour rallonger le chemin de l'autre.
// Un mur est centré sur un croisement (6 × 6) : 0 rien, 1 et 2 murs couchés des joueurs 0 et 1, 3 et 4 murs debout.
export const N = 7, X = N - 1, WALLS = 7;
export const flat = q => q === 1 || q === 2;
export const upright = q => q > 2;
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const cross = (w, r, c) => (r >= 0 && r < X && c >= 0 && c < X ? w[r * X + c] : 0);

/** Case voisine dans une direction, ou -1 si un bord ou un mur l'empêche. */
export function next(w, i, [dr, dc]) {
  const r = Math.floor(i / N), c = i % N, r2 = r + dr, c2 = c + dc;
  if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) return -1;
  const a = Math.min(r, r2), b = Math.min(c, c2);
  const shut = dr ? flat(cross(w, a, c)) || flat(cross(w, a, c - 1)) : upright(cross(w, r, b)) || upright(cross(w, r - 1, b));
  return shut ? -1 : r2 * N + c2;
}

const home = (i, p) => (p ? i >= N * X : i < N);

/** Plus court chemin du joueur p, case de départ comprise, sans tenir compte de l'autre pion. null si tout est fermé. */
export function route(w, from, p) {
  const back = Array(N * N).fill(-1), queue = [from];
  back[from] = from;
  for (let n = 0; n < queue.length; n++) {
    let i = queue[n];
    if (home(i, p)) {
      const path = [i];
      while (i !== from) path.unshift(i = back[i]);
      return path;
    }
    for (const d of DIRS) {
      const to = next(w, i, d);
      if (to >= 0 && back[to] < 0) { back[to] = i; queue.push(to); }
    }
  }
  return null;
}

const placed = (w, i, up, p) => { const n = [...w]; n[i] = 1 + p + (up ? 2 : 0); return n; };

function fits(w, i, up) {
  const r = Math.floor(i / X), c = i % X;
  return !w[i] && !(up ? [cross(w, r - 1, c), cross(w, r + 1, c)].some(upright) : [cross(w, r, c - 1), cross(w, r, c + 1)].some(flat));
}
const open = (w, path) => path.every((i, n) => !n || DIRS.some(d => next(w, path[n - 1], d) === i));

export const G = {
  initial: (turn, walls = [WALLS, WALLS]) => ({ at: [N * X + 3, 3], w: Array(X * X).fill(0), left: walls, turn, quiet: 0 }),
  /** Cases où le pion au trait peut aller : à côté, ou par-dessus l'autre pion. */
  steps(s) {
    const me = s.at[s.turn], other = s.at[1 - s.turn], out = [];
    for (const d of DIRS) {
      const to = next(s.w, me, d);
      if (to < 0) continue;
      if (to !== other) { out.push(to); continue; }
      const over = next(s.w, to, d);
      if (over >= 0) out.push(over);
      else for (const e of DIRS) if (!!e[0] !== !!d[0] && next(s.w, to, e) >= 0) out.push(next(s.w, to, e));
    }
    return out;
  },
  /** Un mur est permis s'il ne touche pas un autre mur et laisse un chemin à chacun. */
  allowed(s, i, up) {
    if (!s.left[s.turn] || !fits(s.w, i, up)) return false;
    const w = placed(s.w, i, up, s.turn);
    s.routes ??= [0, 1].map(p => route(s.w, s.at[p], p));
    return [0, 1].every(p => open(w, s.routes[p]) || route(w, s.at[p], p));
  },
  moves(s) {
    if (s.list) return s.list;
    s.list = G.steps(s).map(to => ({ to }));
    if (s.left[s.turn]) for (let i = 0; i < X * X; i++) for (const up of [false, true]) if (G.allowed(s, i, up)) s.list.push({ wall: i, up });
    return s.list;
  },
  play(s, { to, wall, up }) {
    const p = s.turn, at = [...s.at], left = [...s.left];
    if (wall === undefined) { at[p] = to; return { at, left, w: s.w, turn: 1 - p, quiet: s.quiet + 1 }; }
    left[p]--;
    return { at, left, w: placed(s.w, wall, up, p), turn: 1 - p, quiet: 0 };
  },
  winner(s) {
    const p = [0, 1].find(q => home(s.at[q], q));
    return p === undefined && s.quiet >= 60 ? null : p;
  },
  score(s, p) {
    const far = q => route(s.w, s.at[q], q).length;
    return (far(1 - p) - far(p)) * 10 + (s.left[p] - s.left[1 - p]) * 3 + (s.turn === p ? 5 : -5);
  },
};
