// Souris gourmandes : labyrinthe à boucles, miettes, fromages et chats. Sans affichage.
// Directions : 0 haut, 1 droite, 2 bas, 3 gauche. L'opposée de d est (d + 2) % 4.
export const COLS = 8;
export const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const MOUSE = 4.1, CAT = 2.7, POWER = 7, STUN = 1.2, LOSS = 3, BONUS = 5, LIMIT = 80;

/** Labyrinthe symétrique (demi-tour) sans cul-de-sac. open[i][d] : passage ouvert. */
export function makeMaze(rows, rnd) {
  const n = COLS * rows, open = Array.from({ length: n }, () => [false, false, false, false]);
  const next = (i, d) => {
    const c = (i % COLS) + STEP[d][0], r = Math.floor(i / COLS) + STEP[d][1];
    return c >= 0 && c < COLS && r >= 0 && r < rows ? r * COLS + c : -1;
  };
  const dig = (i, d) => {
    const j = next(i, d);
    open[i][d] = open[j][(d + 2) % 4] = true;
    open[n - 1 - i][(d + 2) % 4] = open[n - 1 - j][d] = true;
  };
  const edges = [];
  for (let i = 0; i < n; i++) for (const d of [1, 2]) if (next(i, d) >= 0) edges.push([rnd(), i, d]);
  edges.sort((a, b) => a[0] - b[0]);
  const root = Array.from({ length: n }, (_, i) => i);
  const find = i => { while (root[i] !== i) i = root[i]; return i; };
  for (const [, i, d] of edges) {
    const j = next(i, d);
    if (find(i) === find(j)) continue;
    dig(i, d);
    root[find(i)] = find(j);
    root[find(n - 1 - i)] = find(n - 1 - j);
  }
  for (let i = 0; i < n; i++) while (open[i].filter(Boolean).length < 2) {
    const shut = [0, 1, 2, 3].filter(d => next(i, d) >= 0 && !open[i][d]);
    dig(i, shut[Math.floor(rnd() * shut.length)]);
  }
  return { rows, n, open, next };
}

export class Pantry {
  /** child[p] : le joueur p est un enfant. */
  constructor(rows, child, rnd) {
    Object.assign(this, { child, rnd, maze: makeMaze(rows, rnd), time: 0 });
    const { n } = this.maze, start = COLS * (rows - 1) + 1;
    const mover = (cell, dir) => ({ home: cell, cell, dir, t: 0, moving: false });
    this.mice = [0, 1].map(p => ({ ...mover(p ? n - 1 - start : start, p ? 2 : 0), want: p ? 2 : 0, power: 0, safe: 2, stun: 0, n: 0 }));
    const mid = Math.floor(rows / 2) * COLS + COLS / 2;
    this.cats = [mid, n - 1 - mid].map(c => ({ ...mover(c, 1), wait: 1.5 }));
    const cheese = COLS * Math.floor(rows * 0.28);
    // 1 miette, 2 fromage
    this.food = Array(n).fill(1);
    for (const i of [cheese, cheese + COLS - 1, n - 1 - cheese, n - COLS - cheese]) this.food[i] = 2;
    for (const o of this.mice) this.food[o.cell] = 0;
  }
  steer(p, d) { this.mice[p].want = d; }
  /** Position en cases, avec la part du chemin déjà faite. */
  at({ cell, dir, t }) { return [(cell % COLS) + STEP[dir][0] * t, Math.floor(cell / COLS) + STEP[dir][1] * t]; }

  /** Distances en cases depuis une case. */
  spread(from) {
    const d = Array(this.maze.n).fill(Infinity), todo = [from];
    d[from] = 0;
    for (const i of todo) for (let k = 0; k < 4; k++) if (this.maze.open[i][k]) {
      const j = this.maze.next(i, k);
      if (d[j] === Infinity) { d[j] = d[i] + 1; todo.push(j); }
    }
    return d;
  }
  /** Avance de v cases ; choose(o) donne la direction à chaque croisement, ou -1 pour rester. */
  walk(o, v, choose, arrive) {
    while (v > 0) {
      if (!o.moving) {
        const d = choose(o);
        if (d < 0) return;
        o.dir = d; o.moving = true;
      }
      const left = 1 - o.t;
      if (v < left) { o.t += v; return; }
      v -= left;
      o.cell = this.maze.next(o.cell, o.dir); o.t = 0; o.moving = false;
      arrive?.(o);
    }
  }
  hunt(cat) {
    const { open } = this.maze, ways = [0, 1, 2, 3].filter(d => open[cat.cell][d]);
    const ahead = ways.filter(d => d !== (cat.dir + 2) % 4);
    let best = null;
    this.mice.forEach((o, p) => {
      if (o.stun > 0 || o.safe > 0) return;
      const d = this.spread(o.cell), far = d[cat.cell] * (this.child[p] ? 1.8 : 1);
      if (!best || far < best.far) best = { far, d, keen: o.power > 0 ? 1 : this.child[p] ? 0.25 : 0.55, flee: o.power > 0 };
    });
    if (best && this.rnd() < best.keen) {
      // Au hasard entre deux chemins aussi courts, pour ne favoriser personne.
      const rank = ways.map(d => [best.d[this.maze.next(cat.cell, d)] * (best.flee ? -1 : 1) + this.rnd() * 0.5, d]);
      return rank.reduce((a, b) => (b[0] < a[0] ? b : a))[1];
    }
    return ahead[Math.floor(this.rnd() * ahead.length)] ?? ways[0];
  }
  /** Renvoie les événements : { type: 'eat' | 'cheese' | 'caught' | 'chase', p }. */
  tick(dt) {
    const out = [];
    this.time += dt;
    this.mice.forEach((o, p) => {
      o.safe -= dt; o.power -= dt;
      if ((o.stun -= dt) > 0) return;
      // Demi-tour possible à tout moment, même entre deux cases.
      if (o.moving && o.want === (o.dir + 2) % 4) {
        o.cell = this.maze.next(o.cell, o.dir); o.dir = o.want; o.t = 1 - o.t;
      }
      const { open } = this.maze;
      this.walk(o, MOUSE * dt, q => (open[q.cell][q.want] ? q.want : open[q.cell][q.dir] ? q.dir : -1), q => {
        const f = this.food[q.cell];
        if (!f) return;
        this.food[q.cell] = 0; q.n++;
        if (f === 2) q.power = POWER;
        out.push({ type: f === 2 ? 'cheese' : 'eat', p });
      });
    });
    for (const cat of this.cats) {
      if ((cat.wait -= dt) > 0) continue;
      const scared = this.mice.some(o => o.power > 0);
      this.walk(cat, CAT * (scared ? 0.65 : 1) * dt, q => this.hunt(q));
      const [x, y] = this.at(cat);
      this.mice.forEach((o, p) => {
        if (o.stun > 0 || cat.wait > 0) return;
        const [mx, my] = this.at(o);
        if (Math.hypot(mx - x, my - y) > 0.55) return;
        if (o.power > 0) {
          o.n += BONUS;
          out.push({ type: 'chase', p, x, y });
          Object.assign(cat, { cell: cat.home, t: 0, moving: false, wait: 3 });
        } else if (o.safe <= 0) {
          if (!this.child[p]) o.n = Math.max(0, o.n - LOSS);
          out.push({ type: 'caught', p, x: mx, y: my });
          Object.assign(o, { cell: o.home, t: 0, moving: false, stun: STUN, safe: STUN + 2 });
        }
      });
    }
    return out;
  }
  /** Fini quand il ne reste rien à manger : 0, 1, null (égalité) ou undefined. */
  winner() {
    if (this.food.some(Boolean) && this.time < LIMIT) return undefined;
    const d = this.mice[0].n - this.mice[1].n;
    return d === 0 ? null : d > 0 ? 0 : 1;
  }
}
