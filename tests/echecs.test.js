import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../app/src/main/assets/www/js/engine.js';
import { best } from '../app/src/main/assets/www/js/games/search.js';
import { G, N, Q } from '../app/src/main/assets/www/js/games/echecs-logic.js';

const sq = n => (8 - n[1]) * 8 + 'abcdefgh'.indexOf(n[0]);
/** Position en notation FEN : les blancs sont le joueur 0. */
function fen(text) {
  const [rows, turn, rights, ep] = text.split(' ');
  const b = [...rows.replace(/\//g, '').replace(/\d/g, n => ' '.repeat(n))]
    .map(c => (c === ' ' ? 0 : ' pnbrqk'.indexOf(c.toLowerCase()) + (c === c.toLowerCase() ? 8 : 0)));
  const castle = Object.entries({ K: 63, Q: 56, k: 7, q: 0 }).filter(([k]) => rights.includes(k)).map(([, i]) => i);
  return { b, turn: turn === 'b' ? 1 : 0, castle, ep: ep === '-' ? -1 : sq(ep), quiet: 0, prev: null };
}
const go = (s, line) => line.split(' ').reduce((q, t) => {
  const mv = G.moves(q).find(v => v.from === sq(t.slice(0, 2)) && v.to === sq(t.slice(2, 4)));
  assert.ok(mv, `${t} est permis`);
  return G.play(q, mv);
}, s);
const perft = (s, d) => (d ? G.moves(s).reduce((n, mv) => n + perft(G.play(s, mv), d - 1), 0) : 1);

test('échecs : nombre de positions conforme aux valeurs de référence', () => {
  assert.equal(perft(G.initial(0), 3), 8902);
  // Plateau miroir quand le joueur du haut commence.
  assert.equal(perft(G.initial(1), 3), 8902);
  for (const [text, depth, count] of [
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', 3, 97862],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', 4, 43238],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', 3, 9467],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -', 3, 62379],
  ]) assert.equal(perft(fen(text), depth), count, text);
});

test('échecs : mat, pat et parties nulles', () => {
  assert.equal(G.winner(go(G.initial(0), 'f2f3 e7e5 g2g4 d8h4')), 1);
  assert.equal(G.drawn(fen('7k/5Q2/6K1/8/8/8/8/8 b - -')), 'Pat');
  assert.equal(G.winner(fen('7k/5Q2/6K1/8/8/8/8/8 b - -')), null);
  assert.ok(G.drawn(fen('7k/8/6K1/8/8/8/8/6N1 b - -')));
  assert.equal(G.drawn(fen('7k/8/6K1/8/8/8/8/6R1 b - -')), null);
  const loop = 'g1f3 g8f6 f3g1 f6g8';
  const once = go(G.initial(0), loop);
  assert.equal(G.winner(once), undefined);
  assert.equal(G.winner(go(once, loop)), null);
  assert.equal(G.winner({ ...G.initial(0), quiet: 100 }), null);
});

test('échecs : promotion au choix, dame retirée et pièces en danger', () => {
  const s = fen('8/P6k/8/8/8/8/8/K7 w - -');
  const ups = G.moves(s).filter(v => v.promo);
  assert.equal(ups.length, 4);
  assert.equal(G.play(s, ups.find(v => v.promo === N)).b[0], N);
  const odd = G.initial(1, [true, false]);
  assert.equal(odd.b.includes(Q), false);
  assert.equal(odd.b.includes(Q + 8), true);
  assert.deepEqual(G.danger(fen('k7/8/8/3p4/4N3/8/8/K7 w - -'), 0), [sq('e4')]);
  assert.deepEqual(G.danger(fen('k7/8/3r4/8/3P4/2P5/8/K7 w - -'), 0), [], 'un pion défendu ne craint pas une tour');
});

test('échecs : l’indice trouve le mat, et bat un joueur au hasard', t => {
  const mate = fen('6k1/5ppp/8/8/8/8/8/K2R4 w - -');
  assert.equal(G.winner(G.play(mate, best(G, mate, 2))), 0);
  const rnd = seeded(3);
  let slow = 0, won = 0;
  for (let i = 0; i < 6; i++) {
    let s = G.initial(i % 2), n = 0;
    while (G.winner(s) === undefined && n++ < 300) {
      const list = G.moves(s);
      if (s.turn) { s = G.play(s, list[Math.floor(rnd() * list.length)]); continue; }
      const t0 = performance.now(), mv = best(G, s, 2);
      slow = Math.max(slow, performance.now() - t0);
      s = G.play(s, mv);
    }
    if (G.winner(s) === 0) won++;
  }
  t.diagnostic(`${won}/6 contre le hasard, ${Math.round(slow)} ms au plus par indice`);
  assert.ok(won >= 5);
});
