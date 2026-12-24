// Serpents : chacun laisse sa trace sur la grille ; le premier qui se cogne perd.
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export class Arena {
  /** through[p] : le joueur p peut traverser son propre corps. */
  constructor(cols, rows, through = [false, false]) {
    Object.assign(this, { cols, rows, through });
    this.grid = new Int8Array(cols * rows).fill(-1);
    const c = Math.floor(cols * 0.3);
    this.snakes = [
      { path: [[c, rows - 4]], dir: DIRS.up, queue: [] },
      { path: [[cols - 1 - c, 3]], dir: DIRS.down, queue: [] },
    ];
    for (const p of [0, 1]) this.set(this.snakes[p].path[0], p);
  }
  set([x, y], p) { this.grid[y * this.cols + x] = p; }
  /** Mur ou corps gênant pour p en (x, y). */
  blocked(x, y, p) {
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return true;
    const q = this.grid[y * this.cols + x];
    return q >= 0 && !(q === p && this.through[p]);
  }
  steer(p, dir) {
    const s = this.snakes[p], last = s.queue.at(-1) ?? s.dir;
    // Pas de demi-tour sur place.
    if (s.queue.length < 2 && dir[0] * last[0] + dir[1] * last[1] === 0) s.queue.push(dir);
  }
  /** Avance d'une case ; renvoie la liste des joueurs qui se cognent. */
  tick() {
    const heads = this.snakes.map(s => {
      s.dir = s.queue.shift() ?? s.dir;
      const [x, y] = s.path.at(-1);
      return [x + s.dir[0], y + s.dir[1]];
    });
    const same = heads[0][0] === heads[1][0] && heads[0][1] === heads[1][1];
    const dead = [0, 1].filter(p => same || this.blocked(...heads[p], p));
    for (const p of [0, 1]) if (!dead.includes(p)) { this.snakes[p].path.push(heads[p]); this.set(heads[p], p); }
    return dead;
  }
}
