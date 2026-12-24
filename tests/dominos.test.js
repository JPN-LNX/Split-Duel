import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../app/src/main/assets/www/js/engine.js';
import { HAND, Table, layout, points } from '../app/src/main/assets/www/js/games/dominos-logic.js';

/** Rectangle occupé par un domino posé, un peu réduit pour tolérer les bords communs. */
const box = (q, size) => {
  const flat = Math.abs(Math.cos(q.angle)) > 0.5, w = (flat ? 2 : 1) * size, h = (flat ? 1 : 2) * size, e = 0.2;
  return [q.x - w / 2 + e, q.y - h / 2 + e, q.x + w / 2 - e, q.y + h / 2 - e];
};
const hit = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];

function round(rnd, turn, counts, greedy, check) {
  const s = new Table(rnd, turn, counts);
  for (let n = 0; s.winner() === undefined; n++) {
    assert.ok(n < 200);
    if (s.mustDraw()) { s.draw(); continue; }
    if (s.mustPass()) { s.pass(); continue; }
    const list = s.hands[s.turn].filter(t => s.sides(t).length);
    if (greedy) list.sort((x, y) => points([y]) - points([x]));
    const t = list[0], sides = s.sides(t);
    assert.ok(s.play(t, sides[Math.floor(rnd() * sides.length)]));
    check?.(s);
  }
  return s;
}

test('dominos : 28 pièces, chaîne juste, et tout tient sur le plateau sans se toucher', t => {
  const rnd = seeded(4);
  let longest = 0, small = 22;
  for (let i = 0; i < 400; i++) round(rnd, i % 2, [HAND, HAND], false, s => {
    assert.equal(s.pile.length + s.hands[0].length + s.hands[1].length + s.chain.length, 28);
    for (let k = 1; k < s.chain.length; k++) assert.equal(s.chain[k - 1].b, s.chain[k].a);
    const { size, spots } = layout(s.chain, s.first, 308, 252), boxes = spots.map(q => box(q, size));
    longest = Math.max(longest, s.chain.length); small = Math.min(small, size);
    boxes.forEach((p, k) => {
      assert.ok(p[0] >= -155 && p[2] <= 155 && p[1] >= -127 && p[3] <= 127, `hors du plateau : ${p}, taille ${size}, ${s.chain.length} dominos`);
      for (const q of boxes.slice(k + 1)) assert.ok(!hit(p, q), 'deux dominos se touchent');
    });
    // Les moitiés voisines se touchent bien : même valeur côte à côte.
    const tip = (k, d) => { const q = spots[k], c = s.chain[k], w = c.a === c.b ? 0 : size / 2; return [q.x + d * w * Math.cos(q.angle), q.y + d * w * Math.sin(q.angle)]; };
    for (let k = 1; k < spots.length; k++) {
      const [x, y] = tip(k - 1, 1), [u, v] = tip(k, -1);
      assert.ok(Math.hypot(x - u, y - v) <= size * 1.6, 'les moitiés égales se suivent');
    }
  });
  t.diagnostic(`chaîne la plus longue ${longest}, plus petite taille ${small}`);
});

test('dominos : égal entre adultes, plus facile pour l’enfant', t => {
  const rnd = seeded(8);
  const wins = (counts, turn) => { const w = [0, 0, 0]; for (let i = 0; i < 2000; i++) w[round(rnd, turn ?? i % 2, counts, true).winner() ?? 2]++; return w; };
  const even = wins([HAND, HAND]), kid = wins([4, HAND]);
  t.diagnostic(`adultes ${even}, enfant contre adulte ${kid}`);
  assert.ok(Math.abs(even[0] - even[1]) < 200);
  assert.ok(kid[0] > kid[1] * 1.4 && kid[1] > 200);
});
