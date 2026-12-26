// Duel de blocs, sans affichage. Grille, pièces et couleurs propres à Split Duel.
import { seeded } from '../engine.js';

export const COLS = 8, ROWS = 14, GARBAGE = 8;
const SHAPES = [
  ['11'],          // duo
  ['111'],         // trio
  ['11', '10'],    // coin
  ['11', '11'],    // carré
  ['111', '100'],  // crochet
  ['111', '001'],  // crochet inverse
  ['111', '101'],  // pont
  ['111', '110'],  // drapeau
];

const cellsOf = rows => rows.flatMap((s, y) => [...s].flatMap((c, x) => (c === '1' ? [[x, y]] : [])));
export const turn = cells => {
  const h = Math.max(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [h - y, x]);
};

export class Board {
  constructor(seed) {
    this.pieceRnd = seeded(seed);         // même suite de pièces pour les deux joueurs
    this.holeRnd = seeded(seed ^ 0x5bd1);
    this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0)); // [0] = ligne du haut
    this.bag = [];
    this.pending = 0;
    this.combo = 0;
    this.over = false;
    this.next = this.pick();
    this.spawn();
  }
  pick() {
    if (!this.bag.length) {
      this.bag = SHAPES.map((_, i) => i);
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.pieceRnd() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    const kind = this.bag.pop();
    return { kind, cells: cellsOf(SHAPES[kind]) };
  }
  spawn() {
    const { kind, cells } = this.next;
    this.next = this.pick();
    const w = Math.max(...cells.map(c => c[0])) + 1;
    this.piece = { kind, cells, x: Math.floor((COLS - w) / 2), y: 0 };
    if (!this.fits(this.piece)) this.over = true;
  }
  fits({ cells, x, y }) {
    return cells.every(([cx, cy]) => {
      const X = x + cx, Y = y + cy;
      return X >= 0 && X < COLS && Y >= 0 && Y < ROWS && !this.grid[Y][X];
    });
  }
  attempt(change) {
    const q = { ...this.piece, ...change };
    if (this.over || !this.fits(q)) return false;
    this.piece = q;
    return true;
  }
  move(dx) { return this.attempt({ x: this.piece.x + dx }); }
  rotate() {
    const cells = turn(this.piece.cells), { x, y } = this.piece;
    return [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0]].some(([dx, dy]) => this.attempt({ cells, x: x + dx, y: y + dy }));
  }
  /** Descend d'une ligne ; renvoie le résultat de la pose si la pièce touche, sinon null. */
  fall() { return this.attempt({ y: this.piece.y + 1 }) ? null : this.lock(); }
  drop() {
    while (this.attempt({ y: this.piece.y + 1 }));
    return this.lock();
  }
  lock() {
    if (this.over) return { cleared: 0, attack: 0 };
    const { cells, x, y, kind } = this.piece;
    for (const [cx, cy] of cells) this.grid[y + cy][x + cx] = kind + 1;
    const kept = this.grid.filter(row => row.some(c => !c));
    const cleared = ROWS - kept.length;
    this.grid = [...Array.from({ length: cleared }, () => Array(COLS).fill(0)), ...kept];
    this.combo = cleared ? this.combo + 1 : 0;
    let attack = cleared ? cleared - 1 + (cleared >= 3 ? 1 : 0) + (this.combo > 1 ? 1 : 0) : 0;
    // Une attaque annule d'abord les lignes que l'on allait recevoir.
    const cancel = Math.min(attack, this.pending);
    attack -= cancel; this.pending -= cancel;
    if (!cleared && this.pending) this.raise();
    if (!this.over) this.spawn();
    return { cleared, attack };
  }
  raise() {
    const n = Math.min(this.pending, 4), hole = Math.floor(this.holeRnd() * COLS);
    this.pending -= n;
    const lost = this.grid.splice(0, n);
    if (lost.some(row => row.some(Boolean))) this.over = true;
    for (let i = 0; i < n; i++) this.grid.push(Array.from({ length: COLS }, (_, x) => (x === hole ? 0 : GARBAGE + 1)));
  }
}
