// Bulles : grille en quinconce, groupes de même couleur et bulles décrochées. Sans affichage.
export const COLS = 10, R = 16, ROW = R * Math.sqrt(3);

export class Sheet {
  /** Grille de rows lignes ; colors couleurs différentes. */
  constructor(rows, colors, rnd, filled = 4) {
    Object.assign(this, { rows, colors, rnd, odd: 0 });
    this.grid = [];
    for (let i = 0; i < filled; i++) this.push();
  }
  /** Décalage de la ligne r : une sur deux est décalée d'un rayon et a une bulle de moins. */
  shift(r) { return (r + this.odd) % 2; }
  wide(r) { return COLS - this.shift(r); }
  at(c, r) { return { x: R + c * 2 * R + this.shift(r) * R, y: R + r * ROW }; }
  get(c, r) { return this.grid[r]?.[c] ?? -1; }
  /** Nouvelle ligne en haut : tout descend d'un cran. */
  push() {
    this.odd = 1 - this.odd;
    const row = [];
    // Des paires, pour qu'il y ait toujours quelque chose à viser.
    for (let c = 0; c < COLS - this.odd; c++) row.push(c % 2 && this.rnd() < 0.55 ? row[c - 1] : Math.floor(this.rnd() * this.colors));
    this.grid.unshift(row);
  }
  around(c, r) {
    const s = this.shift(r) ? 0 : -1;
    return [[c - 1, r], [c + 1, r], [c + s, r - 1], [c + s + 1, r - 1], [c + s, r + 1], [c + s + 1, r + 1]]
      .filter(([x, y]) => y >= 0 && x >= 0 && x < this.wide(y));
  }
  group(c, r, same) {
    const seen = new Set([`${c},${r}`]), todo = [[c, r]];
    for (const [x, y] of todo) for (const q of this.around(x, y)) {
      if (this.get(...q) < 0 || seen.has(`${q}`) || (same && this.get(...q) !== this.get(c, r))) continue;
      seen.add(`${q}`); todo.push(q);
    }
    return todo;
  }
  /** Taille du groupe qu'une bulle de cette couleur formerait en (c, r). */
  wouldPop(c, r, color) {
    const row = this.grid[r], old = row?.[c];
    (this.grid[r] ??= [])[c] = color;
    const n = this.group(c, r, true).length;
    if (row) row[c] = old ?? -1; else this.grid.length = r;
    return n;
  }
  /** Case libre la plus proche du point, contre une autre bulle ou le haut. */
  slot(x, y) {
    let best = null, dist = Infinity;
    for (let r = 0; r <= this.grid.length; r++) for (let c = 0; c < this.wide(r); c++) {
      if (this.get(c, r) >= 0 || (r > 0 && !this.around(c, r).some(q => this.get(...q) >= 0))) continue;
      const k = this.at(c, r), d = Math.hypot(k.x - x, k.y - y);
      if (d < dist) { dist = d; best = [c, r]; }
    }
    return best;
  }
  touches(x, y) {
    if (y <= R) return true;
    return this.grid.some((row, r) => row.some((q, c) => { if (!(q >= 0)) return false; const k = this.at(c, r); return Math.hypot(k.x - x, k.y - y) < R * 1.75; }));
  }
  /** Pose une bulle ; renvoie les bulles éclatées et décrochées : { x, y, color, fell }. */
  place(c, r, color) {
    (this.grid[r] ??= [])[c] = color;
    const out = [], same = this.group(c, r, true);
    if (same.length < 3) return out;
    const take = (list, fell) => { for (const [x, y] of list) { out.push({ ...this.at(x, y), color: this.get(x, y), fell }); this.grid[y][x] = -1; } };
    take(same, false);
    const held = new Set();
    for (let x = 0; x < this.wide(0); x++) if (this.get(x, 0) >= 0) for (const q of this.group(x, 0, false)) held.add(`${q}`);
    const loose = [];
    this.grid.forEach((row, y) => row.forEach((q, x) => { if (q >= 0 && !held.has(`${x},${y}`)) loose.push([x, y]); }));
    take(loose, true);
    while (this.grid.length && !this.grid.at(-1).some(q => q >= 0)) this.grid.pop();
    return out;
  }
  get full() { return this.grid.length > this.rows; }
  /** Couleur utile : une de celles encore présentes. */
  pick() {
    const left = [...new Set(this.grid.flat().filter(q => q >= 0))];
    return left.length ? left[Math.floor(this.rnd() * left.length)] : Math.floor(this.rnd() * this.colors);
  }
}
