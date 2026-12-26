// Labyrinthe des tanks : symétrique (demi-tour), et tout y est accessible.
export const COLS = 4;

/** Murs entre cases. right[r][c] : mur à droite de la case ; below[r][c] : mur dessous. */
export function makeMaze(rows, rnd, density = 0.36) {
  for (;;) {
    const right = Array.from({ length: rows }, () => Array(COLS).fill(false));
    const below = Array.from({ length: rows }, () => Array(COLS).fill(false));
    for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) {
      if (c < COLS - 1 && rnd() < density) right[r][c] = right[rows - 1 - r][COLS - 2 - c] = true;
      if (r < rows - 1 && rnd() < density) below[r][c] = below[rows - 2 - r][COLS - 1 - c] = true;
    }
    if (reachable({ rows, right, below }) === rows * COLS) return { rows, right, below };
  }
}

/** Cases voisines sans mur entre elles. */
export function exits({ rows, right, below }, i) {
  const r = Math.floor(i / COLS), c = i % COLS;
  return [
    c < COLS - 1 && !right[r][c] && i + 1, c > 0 && !right[r][c - 1] && i - 1,
    r < rows - 1 && !below[r][c] && i + COLS, r > 0 && !below[r - 1][c] && i - COLS,
  ].filter(j => j !== false);
}
export function reachable(maze) {
  const seen = new Set([0]), todo = [0];
  while (todo.length) for (const j of exits(maze, todo.pop())) if (!seen.has(j)) { seen.add(j); todo.push(j); }
  return seen.size;
}

/** Rectangles des murs, bords compris, dans l'arène placée en (x, y). */
export function walls(maze, x, y, w, h, t) {
  const cw = w / COLS, ch = h / maze.rows, out = [
    { x: x - t, y: y - t, w: w + 2 * t, h: t }, { x: x - t, y: y + h, w: w + 2 * t, h: t },
    { x: x - t, y, w: t, h }, { x: x + w, y, w: t, h },
  ];
  for (let r = 0; r < maze.rows; r++) for (let c = 0; c < COLS; c++) {
    if (maze.right[r][c]) out.push({ x: x + (c + 1) * cw - t / 2, y: y + r * ch - t / 2, w: t, h: ch + t });
    if (maze.below[r][c]) out.push({ x: x + c * cw - t / 2, y: y + (r + 1) * ch - t / 2, w: cw + t, h: t });
  }
  return out;
}

export const touches = (k, x, y, r) => {
  const dx = x - Math.max(k.x, Math.min(x, k.x + k.w)), dy = y - Math.max(k.y, Math.min(y, k.y + k.h));
  return dx * dx + dy * dy < r * r;
};
