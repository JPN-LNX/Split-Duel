import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../app/src/main/assets/www/js/engine.js';
import { GAMES, category } from '../app/src/main/assets/www/js/games/index.js';
import { SLIPS, phoneMove } from '../app/src/main/assets/www/js/games/search.js';
import { HUES } from '../app/src/main/assets/www/js/theme.js';
import { GAME_WORDS, WORDS, about, setLanguage, t } from '../app/src/main/assets/www/js/lang.js';
import { repair, SAFE } from '../app/src/main/assets/www/js/profile.js';
import { PHONE, erase, ident, others, record, versus } from '../app/src/main/assets/www/js/duels.js';
import { LENGTH, cupOver, cupScore, cupWinner, drawCup, swapGame } from '../app/src/main/assets/www/js/cup.js';
import { Table } from '../app/src/main/assets/www/js/games/dominos-logic.js';
import { bestMove, canPlay, emptyBoard, isFull, lineFrom } from '../app/src/main/assets/www/js/games/align-logic.js';

test('historique : par paire et par jeu, même en changeant de côté', () => {
  const book = {};
  record(book, ['Léa', 'Papa'], 'pong', 0);
  record(book, ['Papa', 'Léa'], 'pong', 1);
  record(book, ['papa', 'Léa'], 'dames', 0);
  record(book, ['Léa', PHONE], 'dames', 1);
  assert.deepEqual(versus(book, ['Léa', 'Papa']).games, [['pong', [2, 0]], ['dames', [0, 1]]]);
  assert.deepEqual(versus(book, ['Papa', 'Léa']).total, [1, 2]);
  assert.deepEqual(others(book, versus(book, ['Léa', 'Papa']).key).map(e => e.total.toSorted()), [[0, 1]]);
  erase(book, ['Papa', 'Léa']);
  assert.deepEqual(versus(book, ['Léa', 'Papa']).games, []);
  assert.equal(ident('  ', 1), '#2');
  assert.equal(ident('#phone', 0), 'phone', 'un prénom ne peut pas se faire passer pour le téléphone');
  // Deux joueurs du même prénom restent deux joueurs.
  record(book, ['Sam', 'Sam'], 'pong', 1);
  assert.deepEqual(versus(book, ['Sam', 'Sam']).total, [0, 1]);
});

test('tournoi : cinq jeux différents, échange possible, un seul gagnant', () => {
  const ids = GAMES.map(g => g.id), rnd = seeded(2), cup = drawCup(ids, false, rnd);
  assert.equal(new Set(cup.ids).size, LENGTH);
  const old = cup.ids[2];
  assert.ok(swapGame(cup, 2, ids, rnd) && cup.ids[2] !== old && new Set(cup.ids).size === LENGTH);
  for (const w of [0, 1, 1, 0]) cup.won.push(w);
  assert.ok(!swapGame(cup, 3, ids, rnd) && cupWinner(cup) === undefined);
  cup.won.push(1);
  assert.ok(cupOver(cup) && cupWinner(cup) === 1);
  assert.deepEqual(cupScore(cup), [2, 3]);
});

test('joueurs : réglages abîmés réparés, et couleurs toujours différentes', () => {
  assert.deepEqual(repair(null).map(q => q.hue), ['violet', 'vert']);
  assert.equal(repair([{ name: 5, face: 'x' }, {}])[0].face, 'chat');
  const same = repair([{ hue: 'bleu' }, { hue: 'bleu' }]);
  assert.notEqual(same[0].hue, same[1].hue);
});

test('couleurs : lisibles, et les paires conseillées restent distinctes pour les daltoniens', () => {
  const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const lab = c => {
    const [r, g, b] = c.map(v => Math.min(1, Math.max(0, v))), f = v => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  // Simulation de Machado (2009) : rouge, vert, bleu.
  const VIEWS = [
    [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
    [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
  ];
  const seen = (h, m) => lab(m.map(r => r.reduce((n, v, i) => n + v * lin(h)[i], 0)));
  for (const [a, b] of SAFE) for (const n of [0, 1]) for (const m of VIEWS) {
    const p = seen(HUES[a][n], m), q = seen(HUES[b][n], m);
    assert.ok(Math.hypot(...p.map((v, i) => v - q[i])) > 40, `${a} et ${b}`);
  }
});

test('langues : chaque texte et chaque jeu est traduit partout, avec les mêmes nombres', () => {
  const digits = s => (s.match(/\d+/g) ?? []).sort().join();
  assert.deepEqual(Object.keys(WORDS), ['en', 'es', 'zh', 'hi', 'ar']);
  for (const [l, words] of Object.entries(WORDS)) {
    assert.deepEqual(Object.keys(words), Object.keys(WORDS.en), l);
    for (const [fr, said] of Object.entries(words)) assert.ok(said && fr.split('#').length === said.split('#').length, `${l} ${fr}`);
    assert.deepEqual(Object.keys(GAME_WORDS[l]).sort(), GAMES.map(g => g.id).sort(), l);
    for (const g of GAMES) {
      const said = GAME_WORDS[l][g.id];
      assert.ok(said.length === 3 && said.every(Boolean), `${l} ${g.id}`);
      assert.equal(digits(said[1]), digits(g.rules), `${l} ${said[1]}`);
      assert.equal(digits(said[2]), digits(g.childHelp), `${l} ${said[2]}`);
    }
  }
  setLanguage('en');
  assert.equal(t('À toi !  3 murs'), 'Your turn!  3 walls');
  assert.equal(t('3 + 4'), '3 + 4');
  assert.equal(about(GAMES[0]).rules, GAME_WORDS.en[GAMES[0].id][1]);
  setLanguage('fr');
  assert.equal(t('À toi !'), 'À toi !');
});

test('catégories : chacune a des jeux, et aucune n’est presque vide', () => {
  const n = {};
  for (const g of GAMES) n[category(g)] = (n[category(g)] ?? 0) + 1;
  assert.deepEqual(Object.keys(n).sort(), ['action', 'plateau', 'reflexion']);
  assert.ok(Object.values(n).every(v => v >= 5));
});

const RULES = {
  morpion: [7, 60], carres: [2, 30], dames: [5, 6], echecs: [2, 6], reversi: [4, 10], murs: [2, 16], territoires: [4, 30], allumettes: [1, 60],
};
for (const [id, [depth, rounds]] of Object.entries(RULES)) test(`seul, ${id} : Difficile bat Facile`, async t2 => {
  const { G } = await import(`../app/src/main/assets/www/js/games/${id}-logic.js`);
  const rnd = seeded(7), wins = [0, 0, 0];
  let slow = 0;
  for (let i = 0; i < rounds; i++) {
    let s = id === 'territoires' ? G.initial(i % 2, 10, [false, false], rnd) : id === 'morpion' ? G.initial(i % 2, true) : id === 'allumettes' ? G.initial(i % 2, -1, rnd) : G.initial(i % 2);
    for (let n = 0; G.winner(s) === undefined && n < 400; n++) {
      const t0 = performance.now(), mv = phoneMove(G, s, s.turn ? 'easy' : 'hard', depth, { rnd });
      slow = Math.max(slow, performance.now() - t0);
      s = G.play(s, mv);
    }
    wins[G.winner(s) ?? 2]++;
  }
  t2.diagnostic(`${id} ${wins}, ${Math.round(slow)} ms au plus`);
  assert.ok(wins[0] > wins[1] * 1.5);
});

test('seul, quatre en ligne et dominos : Difficile bat Facile', t2 => {
  const rnd = seeded(5), four = [0, 0, 0], dom = [0, 0, 0];
  for (let i = 0; i < 20; i++) {
    const b = emptyBoard();
    for (let p = i % 2; ; p = 1 - p) {
      if (isFull(b)) { four[2]++; break; }
      const free = b.map((_, c) => c).filter(c => canPlay(b, c));
      const c = p && rnd() < SLIPS.easy ? free[Math.floor(rnd() * free.length)] : bestMove(b, p, p ? 1 : 6);
      b[c].push(p);
      if (lineFrom(b, c)) { four[p]++; break; }
    }
  }
  for (let i = 0; i < 1500; i++) {
    const s = new Table(rnd, i % 2);
    while (s.winner() === undefined) {
      if (s.mustDraw()) s.draw(); else if (s.mustPass()) s.pass();
      else { const { tile, side } = s.pick(s.turn ? 'easy' : 'hard', rnd); assert.ok(s.play(tile, side)); }
    }
    dom[s.winner() ?? 2]++;
  }
  t2.diagnostic(`quatre en ligne ${four}, dominos ${dom}`);
  assert.ok(four[0] > 15 && dom[0] > dom[1] * 1.1);
});
