import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../app/src/main/assets/www/js/engine.js';
import { best } from '../app/src/main/assets/www/js/games/search.js';
import { G, MAX, MIN } from '../app/src/main/assets/www/js/games/allumettes-logic.js';

test('allumettes : prendre la dernière fait perdre, et l’indice gagne depuis une bonne position', () => {
  assert.equal(G.winner(G.play({ n: 1, turn: 0 }, 1)), 1);
  assert.deepEqual(G.moves({ n: 2, turn: 0 }), [1, 2]);
  const rnd = seeded(2);
  for (let i = 0; i < 200; i++) {
    const kid = i % 2, turn = (i >> 1) % 2;
    let s = G.initial(turn, kid, rnd);
    assert.ok(s.n >= MIN && s.n <= MAX);
    while (G.winner(s) === undefined) {
      const list = G.moves(s);
      s = G.play(s, s.turn === kid ? best(G, s, 1) : list[Math.floor(rnd() * list.length)]);
    }
    assert.equal(G.winner(s), kid);
  }
});
