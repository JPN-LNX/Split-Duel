import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../app/src/main/assets/www/js/engine.js';
import { best } from '../app/src/main/assets/www/js/games/search.js';
import { G, COLS } from '../app/src/main/assets/www/js/games/territoires-logic.js';
import { DOUBLE, Fight, HEAL, SHIELD, beats } from '../app/src/main/assets/www/js/games/chifoumi-logic.js';
import corde from '../app/src/main/assets/www/js/games/corde.js';

/** Manche de corde : rate[p] appuis par seconde. */
function tug(rate, kids, rnd) {
  let done = null;
  const m = { h: 760, phase: 'play', isChild: p => kids[p], sfx() {}, buzz() {}, burst() {}, win(p) { done = p; } };
  const game = corde.create(m);
  game.start(0);
  let t = 0;
  for (; done === null; t += 1 / 120) {
    assert.ok(t < 60, 'manche sans fin');
    for (const p of [0, 1]) if (rnd() < rate[p] / 120) game.down(p);
    game.update(1 / 120);
  }
  return { done, t };
}
test('corde : égale à vitesse égale, et l’enfant compense un rythme plus lent', t => {
  const rnd = seeded(6);
  const run = (rate, kids) => { const w = [0, 0], time = []; for (let i = 0; i < 300; i++) { const r = tug(rate, kids, rnd); w[r.done]++; time.push(r.t); } return { w, median: +time.sort((a, b) => a - b)[150].toFixed(1), max: +time.at(-1).toFixed(1) }; };
  const even = run([7, 7], [false, false]), kid = run([4.2, 7], [true, false]), lazy = run([4.2, 7], [false, false]);
  t.diagnostic(JSON.stringify({ even, kid, lazy }));
  assert.ok(Math.abs(even.w[0] - even.w[1]) < 60);
  assert.ok(kid.w[0] > 120 && lazy.w[0] < 20);
});

test('territoires : équitable, toujours fini, et l’enfant part devant', t => {
  const rnd = seeded(3);
  const run = (wide, n) => {
    const w = [0, 0, 0]; let turns = 0;
    for (let i = 0; i < n; i++) {
      let s = G.initial(i % 2, i % 3 ? 8 : 12, wide, rnd), k = 0;
      assert.equal(s.b.length % COLS, 0);
      while (G.winner(s) === undefined) {
        assert.ok(++k < 120 && G.moves(s).length === 4);
        const before = JSON.stringify(s), list = G.moves(s), next = G.play(s, rnd() < 0.15 ? list[Math.floor(rnd() * 4)] : best(G, s, 1));
        assert.equal(JSON.stringify(s), before);
        s = next;
      }
      turns += k / n; w[G.winner(s) ?? 2]++;
    }
    return { w, turns: Math.round(turns) };
  };
  const even = run([false, false], 200), kid = run([true, false], 200);
  let slow = 0;
  for (let i = 0; i < 20; i++) { const s = G.initial(0, 12, [true, false], rnd), t0 = performance.now(); best(G, s, 4); slow = Math.max(slow, performance.now() - t0); }
  t.diagnostic(JSON.stringify({ even, kid, slow: Math.round(slow) }));
  assert.ok(Math.abs(even.w[0] - even.w[1]) < 45);
  assert.ok(kid.w[0] > kid.w[1] * 1.3 && kid.w[1] > 10);
});

test('chifoumi : signes, pouvoirs et avantage de l’enfant', t => {
  assert.ok(beats(1, 0) && beats(2, 1) && beats(0, 2) && !beats(0, 1));
  const s = new Fight();
  assert.deepEqual(s.clash(0, 2), { w: 0, lost: 1 });
  assert.deepEqual(s.owned[0], [true, false, false]);
  assert.ok(s.use(0, SHIELD) && !s.use(0, HEAL) && !s.use(1, DOUBLE));
  assert.deepEqual(s.clash(1, 1), { w: null, lost: 0 });
  assert.ok(s.armed[0][SHIELD], 'une égalité garde le bouclier');
  assert.deepEqual(s.clash(1, 2), { w: 1, lost: 0 });
  assert.ok(!s.armed[0][SHIELD] && s.owned[1][DOUBLE]);
  assert.ok(s.use(1, DOUBLE));
  assert.deepEqual(s.clash(1, 2), { w: 1, lost: 2 });
  const rnd = seeded(5), sign = () => Math.floor(rnd() * 3);
  const run = gifts => { const w = [0, 0]; let n = 0; for (let i = 0; i < 2000; i++) { const f = new Fight(gifts); while (f.winner() === undefined) { for (const p of [0, 1]) for (const k of [0, 1, 2]) if (rnd() < 0.7) f.use(p, k); f.clash(sign(), sign()); n++; } w[f.winner()]++; } return { w, duels: Math.round(n / 2000) }; };
  const even = run([false, false]), kid = run([true, false]);
  t.diagnostic(JSON.stringify({ even, kid }));
  assert.ok(Math.abs(even.w[0] - even.w[1]) < 200 && kid.w[0] > kid.w[1] * 1.5);
});
