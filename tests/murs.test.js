import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../app/src/main/assets/www/js/engine.js';
import { best } from '../app/src/main/assets/www/js/games/search.js';
import { G, N, X, WALLS, route } from '../app/src/main/assets/www/js/games/murs-logic.js';

const cell = (r, c) => r * N + c, node = (r, c) => r * X + c;
const base = (at, walls = []) => {
  const s = { ...G.initial(0), at };
  for (const [i, q] of walls) s.w[i] = q;
  return s;
};

test('murs : pas, saut et passage en biais', () => {
  assert.deepEqual(G.steps(G.initial(0)).sort((a, b) => a - b), [cell(5, 3), cell(6, 2), cell(6, 4)]);
  const face = [cell(4, 3), cell(3, 3)];
  assert.ok(G.steps(base(face)).includes(cell(2, 3)), 'on saute par-dessus l’autre');
  const shut = G.steps(base(face, [[node(2, 3), 1]]));
  assert.ok(!shut.includes(cell(2, 3)) && shut.includes(cell(3, 2)) && shut.includes(cell(3, 4)), 'mur derrière : on passe à côté');
  assert.ok(!G.steps(base([cell(4, 3), cell(0, 0)], [[node(3, 2), 1]])).includes(cell(3, 3)), 'un mur arrête le pion');
});

test('murs : pas de mur croisé, collé, en trop, ni qui enferme', () => {
  const s = base([cell(6, 3), cell(0, 3)], [[node(2, 2), 1]]);
  assert.ok(!G.allowed(s, node(2, 2), true));
  assert.ok(!G.allowed(s, node(2, 3), false));
  assert.ok(G.allowed(s, node(2, 4), false));
  assert.ok(!G.allowed({ ...s, left: [0, 5] }, node(4, 4), false));
  // Le pion du bas est dans un coin, avec une seule sortie.
  const corner = base([cell(6, 0), cell(0, 3)], [[node(5, 1), 3]]);
  assert.ok(!G.allowed(corner, node(4, 0), false));
});

test('murs : les parties se terminent, un chemin reste toujours, et l’indice joue bien', t => {
  const rnd = seeded(9);
  let slow = 0, won = 0, turns = 0;
  for (let i = 0; i < 20; i++) {
    let s = G.initial(i % 2, [WALLS, WALLS + 3 * (i % 2)]), n = 0;
    while (G.winner(s) === undefined) {
      assert.ok(++n < 1500 && [0, 1].every(p => route(s.w, s.at[p], p)));
      const list = G.moves(s), t0 = performance.now();
      const mv = s.turn ? list[Math.floor(rnd() * list.length)] : best(G, s, 2);
      if (!s.turn) slow = Math.max(slow, performance.now() - t0);
      s = G.play(s, mv);
    }
    turns += n / 20;
    if (G.winner(s) === 0) won++;
  }
  t.diagnostic(`${won}/20 contre le hasard, ${Math.round(turns)} coups, ${Math.round(slow)} ms au plus par indice`);
  assert.ok(won >= 18);
  // Deux bons joueurs : la partie avance aussi.
  const wins = [0, 0, 0];
  for (let i = 0; i < 10; i++) {
    let s = G.initial(i % 2);
    for (let k = 0; k < 2; k++) { const l = G.moves(s); s = G.play(s, l[Math.floor(rnd() * l.length)]); }
    while (G.winner(s) === undefined) s = G.play(s, best(G, s, 2));
    wins[G.winner(s) ?? 2]++;
  }
  t.diagnostic(`bons joueurs, victoires et nulles : ${wins}`);
  assert.ok(wins[2] <= 3);
});
