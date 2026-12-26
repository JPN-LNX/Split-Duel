import test from 'node:test';
import assert from 'node:assert/strict';
import { W, seeded } from '../app/src/main/assets/www/js/engine.js';
import { GAMES } from '../app/src/main/assets/www/js/games/index.js';
import { hasBot, pilot } from '../app/src/main/assets/www/js/bots.js';

const DT = 1 / 120, BOARDS = ['align', 'morpion', 'carres', 'dames', 'echecs', 'reversi', 'murs', 'territoires', 'allumettes', 'dominos'];

/** Manches entre deux robots : levels[p]. Renvoie victoires et durée médiane. */
function bout(id, levels, rounds, h = 760) {
  const real = Math.random, rnd = Math.random = seeded(11);
  try {
    const wins = [0, 0, 0], times = [];
    let done;
    const m = {
      w: W, h, phase: 'play', seats: [0], bot: 'easy', isChild: () => false, sfx() {}, buzz() {},
      burst(x, y) { assert.ok(Number.isFinite(x + y)); },
      toSide: (p, q) => (p ? { x: W - q.x, y: h / 2 - q.y } : { x: q.x, y: q.y - h / 2 }),
      win(p) { if (done === undefined) done = p; },
    };
    const game = GAMES.find(g => g.id === id).create(m), bots = levels.map((l, p) => pilot(m, game, id, l, p, rnd));
    for (let k = 0; k < rounds; k++) {
      bots.forEach(b => b.reset());
      game.start(k); done = undefined;
      let i = 0;
      for (; done === undefined; i++) {
        assert.ok(i < 600 * 120, `${id} : manche sans fin`);
        for (const b of i % 2 ? bots : bots.toReversed()) if (done === undefined) b.step(DT);
        if (done === undefined) game.update(DT);
      }
      wins[done ?? 2]++; times.push(i * DT);
    }
    return { wins, median: +times.sort((a, b) => a - b)[rounds >> 1].toFixed(1) };
  } finally { Math.random = real; }
}

test('seul : le téléphone sait jouer à tous les jeux', () => {
  for (const g of GAMES.filter(q => !q.alone)) assert.notEqual(hasBot(g.id), BOARDS.includes(g.id), g.id);
});
const ONLY = globalThis.process.env.JEU;
for (const { id } of GAMES.filter(g => hasBot(g.id) && (!ONLY || ONLY.split(',').includes(g.id)))) test(`seul, ${id} : le niveau change la force du téléphone`, t => {
  const long = ['hockey', 'bulles', 'souris', 'tanks', 'bombes', 'serpents', 'envahisseurs'].includes(id), n = long ? 16 : 30;
  const top = bout(id, ['hard', 'medium'], n), low = bout(id, ['medium', 'easy'], n, 640), flip = bout(id, ['easy', 'hard'], n);
  t.diagnostic(`${id} difficile/moyen ${JSON.stringify(top)} moyen/facile ${JSON.stringify(low)} facile/difficile ${JSON.stringify(flip)}`);
  if (id === 'chifoumi') return; // du hasard : seul un joueur qui a des habitudes sent la différence
  const wide = flip.wins[1] > flip.wins[0] * 1.5;
  assert.ok(wide && (['bombes', 'flipper'].includes(id) || (top.wins[0] > top.wins[1] && low.wins[0] > low.wins[1])));
});
