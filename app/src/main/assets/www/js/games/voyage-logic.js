// Voyage en briques : balles, briques et bonus d'un niveau. Sans affichage.
import { clamp, onPaddle } from '../engine.js';

export const COLS = 10, BW = 38, BH = 21, LEFT = 10, R = 7, PADDLE = 14;
const HITS = { d: 2, t: 3, f: 2 }, FALL = 140, SHOT = 520, FUSE = 0.09, REGROW = 7, HOLD = 2.5;
// Chance de chaque bonus. Les deux derniers sont des pièges, absents du niveau Enfant.
export const GIFTS = { wide: 3, many: 3, slow: 2, fire: 1.6, sticky: 2, laser: 2, net: 2, life: 0.6, small: 1.4, fast: 1.2 };
const LAST = { wide: 15, small: 12, slow: 10, fast: 8, fire: 6, sticky: 14, laser: 8 };
export const isTrap = k => k === 'small' || k === 'fast';

export class Voyage {
  /** rows : plan de 10 signes par ligne ; floor : hauteur de la raquette ; world : 0 à 7, un peu plus vite à chaque monde. */
  constructor(rows, { w, top, floor, kid, world, rnd }) {
    Object.assign(this, { w, top, floor, kid, rnd, time: 0, n: 0, lives: kid ? 5 : 3, lost: 0, combo: 0, calm: 0 });
    this.speed = (325 + world * 9) * (kid ? 0.73 : 1);
    this.bricks = rows.flatMap((row, r) => [...row].flatMap((k, c) => (k === '.' ? [] : [{
      k: /\d/.test(k) ? '1' : k, tone: /\d/.test(k) ? +k - 1 : (r + c) % 5, hp: HITS[k] ?? 1, c, r, x: LEFT + c * BW, y: top + r * BH, alive: true, seen: k !== 'f', t: 0,
    }])));
    this.roads(rows);
    this.x = w / 2; this.balls = []; this.gifts = []; this.shots = []; this.on = {}; this.net = false;
    this.serve();
  }
  /** Chemin des briques mobiles : les cases vides autour, partagées entre celles d'un même trou. */
  roads(rows) {
    rows.forEach((row, r) => {
      for (const { index, 0: run } of row.matchAll(/[.m]+/g)) {
        const list = this.bricks.filter(b => b.k === 'm' && b.r === r && b.c >= index && b.c < index + run.length), part = (run.length * BW) / list.length;
        list.forEach((b, i) => { b.from = LEFT + index * BW + i * part; b.to = b.from + part - BW; b.way = i % 2 ? -1 : 1; });
      }
    });
  }
  get half() { return (this.kid ? 56 : 40) * (this.on.wide > 0 ? 1.5 : this.on.small > 0 ? 0.68 : 1); }
  /** Briques à casser pour finir : ni l'acier, ni celles qui repoussent. */
  get left() { return this.bricks.filter(b => b.alive && b.k !== 'x' && b.k !== 'r').length; }
  move(x) { this.x = clamp(x, this.half, this.w - this.half); }
  serve() { this.balls = [{ held: 0, wait: HOLD, x: this.x, y: this.floor - PADDLE / 2 - R, dx: 0, dy: -1, idle: 0 }]; }
  /** Doigt levé : les balles tenues partent. */
  release() { for (const b of this.balls) if (b.held !== null) this.go(b); }
  go(b) {
    const a = b.held ? clamp(b.held / this.half, -1, 1) * 1.05 : (this.rnd() - 0.5) * 0.9;
    Object.assign(b, { held: null, dx: Math.sin(a), dy: -Math.cos(a), idle: 0 });
  }

  /** Avance et renvoie les événements : { type, x, y, ... }. */
  tick(dt) {
    const out = this.out = [];
    this.time += dt; this.calm += dt;
    for (const k in this.on) this.on[k] -= dt;
    this.move(this.x);
    for (const b of this.bricks) this.live(b, dt);
    for (const b of [...this.balls]) this.fly(b, dt);
    this.was = this.x;
    this.glow = Math.max(0, (this.glow ?? 0) - dt);
    this.balls = this.balls.filter(b => !b.gone);
    this.fire(dt);
    this.fall(dt);
    // Dernières briques difficiles à atteindre : un laser vient aider.
    if (this.left <= 4 && this.calm > (this.kid ? 9 : 14)) { this.calm = 0; this.gifts.push({ kind: 'laser', x: this.w / 2, y: this.top }); }
    if (!this.balls.length) {
      this.lives--; this.lost++; this.on = {}; this.gifts = []; this.shots = [];
      out.push({ type: 'lost' });
      if (this.lives > 0) this.serve();
    }
    return out;
  }
  live(b, dt) {
    if (b.k === 'm' && b.alive) {
      b.x += b.way * 46 * dt;
      if (b.x < b.from || b.x > b.to) { b.x = clamp(b.x, b.from, b.to); b.way = -b.way; }
    }
    if (b.k === 'r' && !b.alive && (b.t -= dt) <= 0 && !this.balls.some(q => q.x > b.x - R && q.x < b.x + BW + R && q.y > b.y - R && q.y < b.y + BH + R)) b.alive = true;
    if (b.lit > 0 && (b.lit -= dt) <= 0) this.blast(b);
  }
  blast(b) {
    this.out.push({ type: 'blast', x: b.x + BW / 2, y: b.y + BH / 2 });
    b.lit = 0;
    for (const q of this.bricks) if (q.alive && q !== b && Math.abs(q.x - b.x) < BW * 1.5 && Math.abs(q.y - b.y) < BH * 1.5) this.strike(q, true);
  }
  /** Un coup sur une brique ; hard : la casse d'un seul coup. */
  strike(b, hard = false) {
    if (b.k === 'x' || b.k === 'l') { this.out.push({ type: 'clang', x: b.x + BW / 2, y: b.y + BH / 2 }); return; }
    b.hp = hard ? 0 : b.hp - 1;
    if (!b.seen) b.seen = true;
    const x = b.x + BW / 2, y = b.y + BH / 2;
    if (b.k !== 'r') this.calm = 0;
    if (b.hp > 0) { this.out.push({ type: 'crack', x, y }); return; }
    b.alive = false;
    this.n += 10 + 2 * Math.min(20, this.combo++);
    this.out.push({ type: 'break', x, y, tone: b.tone });
    if (b.k === 'b') b.lit = FUSE;
    if (b.k === 'r') { b.t = REGROW; b.hp = 1; return; }
    if (b.k === 'k') { for (const q of this.bricks) if (q.k === 'l') q.k = '1'; this.out.push({ type: 'open' }); }
    if (b.k === 'n') this.balls.push({ held: null, x, y, dx: Math.sin(0.5), dy: Math.cos(0.5), idle: 0 });
    if (b.k === 'c' || (this.rnd() < 0.12 && this.gifts.length < 2)) this.gifts.push({ kind: this.draw(), x, y });
  }
  draw() {
    const list = Object.entries(GIFTS).filter(([k]) => !(this.kid && isTrap(k)));
    let v = this.rnd() * list.reduce((s, [, q]) => s + q, 0);
    return list.find(([, q]) => (v -= q) < 0)?.[0] ?? 'wide';
  }
  take(kind) {
    this.n += 50;
    this.out.push({ type: 'gift', kind, x: this.x, y: this.floor });
    if (kind === 'life') this.lives = Math.min(7, this.lives + 1);
    if (kind === 'net') this.net = true;
    if (kind === 'many') for (const b of this.balls.slice(0, 4)) for (const s of [-1, 1]) {
      const a = Math.atan2(b.dx, b.dy) + s * 0.4;
      this.balls.push(b.held === null ? { held: null, x: b.x, y: b.y, dx: Math.sin(a), dy: Math.cos(a), idle: 0 } : { ...b, held: b.held + s * 14 });
    }
    if (LAST[kind]) this.on[kind] = LAST[kind];
    if (kind === 'wide') this.on.small = 0;
    if (kind === 'small') this.on.wide = 0;
    if (kind === 'slow') this.on.fast = 0;
    if (kind === 'fast') this.on.slow = 0;
  }
  fall(dt) {
    for (const k of this.gifts) {
      const was = k.y;
      k.y += FALL * dt;
      if (was <= this.floor && k.y > this.floor && Math.abs(k.x - this.x) < this.half + 14) { k.gone = true; this.take(k.kind); }
      if (k.y > this.floor + 40) k.gone = true;
    }
    this.gifts = this.gifts.filter(k => !k.gone);
  }
  fire(dt) {
    if (this.on.laser > 0 && (this.load = (this.load ?? 0) - dt) <= 0) {
      this.load = 0.36;
      for (const s of [-1, 1]) this.shots.push({ x: this.x + s * (this.half - 5), y: this.floor - 12 });
      this.out.push({ type: 'shot' });
    }
    for (const k of this.shots) {
      k.y -= SHOT * dt;
      const b = this.bricks.find(q => q.alive && k.x > q.x && k.x < q.x + BW && k.y > q.y && k.y < q.y + BH);
      if (b) { k.y = -99; this.strike(b); }
    }
    this.shots = this.shots.filter(k => k.y > 0);
  }
  fly(b, dt) {
    if (b.held !== null) {
      b.x = clamp(this.x + b.held, R, this.w - R); b.y = this.floor - PADDLE / 2 - R;
      if ((b.wait -= dt) <= 0) this.go(b);
      return;
    }
    // Trop longtemps sans rien casser : elle change un peu de route, pour ne jamais tourner en rond.
    if ((b.idle += dt) > 8) { this.aim(b, Math.atan2(b.dx, b.dy) + (this.rnd() - 0.5) * 0.8); b.idle = 6; }
    const v = this.speed * Math.min(1.45, 1 + this.time * 0.004) * (this.on.slow > 0 ? 0.7 : this.on.fast > 0 ? 1.25 : 1) * dt;
    b.x += b.dx * v;
    if (b.x < R || b.x > this.w - R) { b.x = clamp(b.x, R, this.w - R); b.dx = -b.dx; this.out.push({ type: 'wall' }); }
    this.crash(b, 'x', 'dx');
    b.y += b.dy * v;
    if (b.y < this.top - 14 + R) { b.y = this.top - 14 + R; b.dy = Math.abs(b.dy); this.out.push({ type: 'wall' }); }
    this.crash(b, 'y', 'dy');
    if (onPaddle(b, R, { x: this.x, was: this.was, half: this.half, y: this.floor, thick: PADDLE }, 1)) {
      b.x = clamp(b.x, R, this.w - R);
      this.glow = 0.12; b.idle = 0; this.combo = 0;
      const off = clamp(b.x - this.x, -this.half, this.half);
      if (this.on.sticky > 0) Object.assign(b, { held: off || 0.01, wait: HOLD });
      else this.aim(b, Math.PI - (off / this.half) * 1.05);
      this.out.push({ type: 'pad', x: b.x, y: b.y });
    }
    if (b.dy > 0 && b.y > this.floor + 20 && this.net) { this.net = false; b.dy = -b.dy; this.out.push({ type: 'net', x: b.x, y: b.y }); }
    if (b.y > this.floor + 34) b.gone = true;
  }
  /** Direction a, jamais trop couchée : la balle doit finir par redescendre. 0 vers le bas, π vers le haut. */
  aim(b, a) {
    b.dx = Math.sin(a); b.dy = Math.cos(a);
    if (Math.abs(b.dy) < 0.25) { b.dy = (b.dy < 0 ? -1 : 1) * 0.25; b.dx = Math.sign(b.dx) * Math.sqrt(1 - 0.0625); }
  }
  crash(b, axis, d) {
    if (b.y > this.top + 16 * BH) return;
    let back = false;
    for (const q of this.bricks) {
      if (!q.alive) continue;
      const nx = clamp(b.x, q.x, q.x + BW), ny = clamp(b.y, q.y, q.y + BH);
      if ((b.x - nx) ** 2 + (b.y - ny) ** 2 >= R * R) continue;
      const firm = q.k === 'x' || q.k === 'l', middle = axis === 'x' ? q.x + BW / 2 : q.y + BH / 2;
      const soft = q.k === 'v' || (this.on.fire > 0 && !firm);
      // Une balle qui s'éloigne déjà de la brique ne la frappe pas une deuxième fois.
      if (!soft && (middle - b[axis]) * b[d] <= 0) continue;
      this.strike(q, soft);
      if (!firm && q.k !== 'r') b.idle = 0;
      if (!soft) back = true;
    }
    if (back) b[d] = -b[d];
  }
  get state() { return this.lives <= 0 ? 'lost' : this.left ? 'play' : 'won'; }
}
