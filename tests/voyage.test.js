import test from 'node:test';
import assert from 'node:assert/strict';
import { onPaddle, seeded } from '../app/src/main/assets/www/js/engine.js';
import { BH, Voyage } from '../app/src/main/assets/www/js/games/voyage-logic.js';
import { LEVELS, PER_WORLD, WORLDS, isOpen, mapOf, starsFor } from '../app/src/main/assets/www/js/games/voyage-maps.js';

const DT = 1 / 120, FLOOR = 541;
const start = (rows, o = {}) => new Voyage(rows, { w: 400, top: 66, floor: FLOOR, kid: false, world: 0, rnd: seeded(5), ...o });

/** Joueur moyen : va sous la balle la plus basse, avec un écart au hasard pour varier les angles. */
function run(n, kid, seed) {
  const rnd = seeded(seed), v = start(mapOf(n), { kid, world: Math.floor(n / PER_WORLD), rnd });
  let off = 0, was = 0, slow = 0;
  while (v.state === 'play' && v.time < 400) {
    const b = v.balls.filter(q => q.held === null && q.dy > 0).sort((p, q) => q.y - p.y)[0];
    if (v.balls.length !== was || Math.floor(v.time * 2) !== slow) { off = (rnd() - 0.5) * 2.1 * v.half; was = v.balls.length; slow = Math.floor(v.time * 2); }
    const to = b ? b.x + off : v.x;
    v.move(v.x + Math.max(-5, Math.min(5, to - v.x)));
    for (const e of v.tick(DT)) if (e.x !== undefined) assert.ok(Number.isFinite(e.x + e.y));
    for (const q of v.balls) assert.ok(q.x >= 0 && q.x <= 400 && q.y > 40, 'balle dans le jeu');
  }
  return v;
}

test('voyage : les plans sont bien écrits et tiennent à l’écran', () => {
  assert.equal(LEVELS, 64);
  const seen = new Set();
  for (let n = 0; n < LEVELS; n++) {
    const rows = mapOf(n);
    assert.ok(rows.every(r => /^[.1-5dtxbvmfcklnr]{10}$/.test(r)), `niveau ${n + 1} : ${rows}`);
    assert.ok(rows.length <= 9 && 66 + rows.length * BH < FLOOR - 200, `niveau ${n + 1} trop haut`);
    assert.equal(/l/.test(rows.join('')) && !/k/.test(rows.join('')), false, `niveau ${n + 1} : cadenas sans clé`);
    seen.add(rows.join());
  }
  assert.equal(seen.size, LEVELS);
  assert.equal(new Set(WORLDS.map(w => w.id)).size, 8);
});
test('voyage : chaque niveau peut être gagné', t => {
  const slow = [];
  for (let n = 0; n < LEVELS; n++) {
    let v, tries = 0;
    do v = run(n, true, 100 * n + ++tries); while (v.state !== 'won' && tries < 12);
    assert.equal(v.state, 'won', `niveau ${n + 1} : ${v.left} briques restent ${v.bricks.filter(b => b.alive).map(b => b.k + b.c + ',' + b.r)} ${JSON.stringify([v.balls, v.time, v.calm])}`);
    slow.push(`${n + 1}:${Math.round(v.time)}s/${tries}`);
  }
  t.diagnostic(slow.join(' '));
});
test('voyage : briques spéciales', () => {
  const only = k => { const v = start([`${k}....1....`]); v.out = []; return [v, v.bricks[0]]; };
  let [v, b] = only('x'); v.strike(b, true); assert.ok(b.alive);
  [v, b] = only('t'); v.strike(b); v.strike(b); assert.ok(b.alive); v.strike(b); assert.ok(!b.alive);
  [v, b] = only('f'); assert.ok(!b.seen); v.strike(b); assert.ok(b.alive && b.seen);
  [v, b] = only('c'); v.strike(b); assert.equal(v.gifts.length, 1);
  [v, b] = only('n'); v.strike(b); assert.equal(v.balls.length, 2);
  [v, b] = only('r'); assert.equal(v.left, 1); v.strike(b); assert.ok(!b.alive); for (let i = 0; i < 900; i++) v.live(b, DT); assert.ok(b.alive);
  v = start(['lk.1......']); v.out = []; v.strike(v.bricks[0]); assert.ok(v.bricks[0].alive); v.strike(v.bricks[1]); v.strike(v.bricks[0]); assert.ok(!v.bricks[0].alive);
  v = start(['1b1.....1.', '111.......']); v.out = []; v.strike(v.bricks[1]); for (const q of v.bricks) v.live(q, 0.2); assert.equal(v.left, 1);
  v = start(['m........m']); for (let i = 0; i < 4000; i++) { v.out = []; for (const q of v.bricks) v.live(q, DT); assert.ok(v.bricks[0].x + 38 <= v.bricks[1].x + 0.01); }
});
test('voyage : bonus, vies et étoiles', () => {
  const v = start(['1111111111'], { kid: true });
  v.out = [];
  const half = v.half;
  v.take('wide'); assert.ok(v.half > half); v.take('small'); assert.ok(v.half < half);
  v.take('life'); assert.equal(v.lives, 6);
  v.release(); v.take('many'); assert.equal(v.balls.length, 3);
  for (let i = 0; i < 400; i++) assert.ok(!['small', 'fast'].includes(v.draw()));
  v.balls = []; v.tick(DT); assert.equal(v.lives, 5); assert.equal(v.balls.length, 1);
  assert.deepEqual([0, 1, 2, 4].map(starsFor), [3, 2, 1, 1]);
  assert.ok(isOpen({}, 0) && isOpen({}, 8) && !isOpen({}, 1) && isOpen({ 0: { s: 1 } }, 1));
});
test('raquette : aucune balle ne la traverse, même aux bouts ou quand le doigt saute', () => {
  const rnd = seeded(8), thick = 14;
  for (let n = 0; n < 4000; n++) {
    const way = n % 2 ? 1 : -1, half = 27 + rnd() * 60, a = (rnd() - 0.5) * 2.4, step = 2 + rnd() * 5;
    const b = { x: 200 + (rnd() - 0.5) * (2 * half + 12), y: 300 - way * 60, dx: Math.sin(a), dy: Math.cos(a) * way };
    let x = 200, was = 200, hit = false;
    for (let i = 0; i < 80 && !hit; i++) {
      if (i % 2 === 0) x = Math.max(half, Math.min(400 - half, x + (rnd() - 0.5) * 90)); // le doigt bouge par à-coups
      b.x += b.dx * step; b.y += b.dy * step;
      hit = onPaddle(b, 7, { x, was, half, y: 300, thick }, way);
      was = x;
      if (hit || (b.y - 300) * way < thick / 2) {
        const nx = Math.max(x - half, Math.min(x + half, b.x)), ny = Math.max(293, Math.min(307, b.y));
        assert.ok(Math.hypot(b.x - nx, b.y - ny) >= 6.99, 'la balle entre dans la raquette');
      }
    }
  }
});
