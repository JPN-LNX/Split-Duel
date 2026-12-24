// Règles de « Quatre en ligne », sans affichage. Une case vaut null, 0 ou 1.
export const COLS = 7, ROWS = 6;
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

export const emptyBoard = () => Array.from({ length: COLS }, () => []);
export const canPlay = (b, c) => c >= 0 && c < COLS && b[c].length < ROWS;
export const isFull = b => b.every(col => col.length === ROWS);

/** Les cases alignées passant par le dernier pion de la colonne c, ou null. */
export function lineFrom(b, c) {
  const r = b[c].length - 1, p = b[c][r];
  for (const [dx, dy] of DIRS) {
    const cells = [[c, r]];
    for (const s of [1, -1]) {
      for (let x = c + dx * s, y = r + dy * s; b[x]?.[y] === p && y >= 0; x += dx * s, y += dy * s) cells.push([x, y]);
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

const ORDER = [3, 2, 4, 1, 5, 0, 6];

function search(b, p, depth, alpha, beta) {
  if (isFull(b)) return 0;
  if (!depth) {
    let v = 0;
    b.forEach((col, x) => col.forEach(q => { v += (q === p ? 1 : -1) * (3 - Math.abs(3 - x)); }));
    return v;
  }
  for (const c of ORDER) {
    if (!canPlay(b, c)) continue;
    b[c].push(p);
    const v = lineFrom(b, c) ? 1000 + depth : -search(b, 1 - p, depth - 1, -beta, -alpha);
    b[c].pop();
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return alpha;
}

/** Meilleure colonne pour le joueur p. */
export function bestMove(b, p, depth = 5) {
  let best = -1, top = -Infinity;
  for (const c of ORDER) {
    if (!canPlay(b, c)) continue;
    b[c].push(p);
    const v = lineFrom(b, c) ? 1000 + depth : -search(b, 1 - p, depth - 1, -Infinity, -top);
    b[c].pop();
    if (v > top) { top = v; best = c; }
  }
  return best;
}
