import test from 'node:test';
import assert from 'node:assert/strict';
const dir = '../app/src/main/assets/www/js/games/';
const { seeded } = await import('../app/src/main/assets/www/js/engine.js');
const { best } = await import(dir + 'search.js');
const { G: morpion } = await import(dir + 'morpion-logic.js');
const { G: carres, EDGES } = await import(dir + 'carres-logic.js');
const { G: dames, owner } = await import(dir + 'dames-logic.js');
const { G: reversi } = await import(dir + 'reversi-logic.js');
const { question } = await import(dir + 'calcul-logic.js');
const { COLS, makeMaze, reachable } = await import(dir + 'tanks-logic.js');
const { Arena, DIRS } = await import(dir + 'serpents-logic.js');
const { GAMES } = await import(dir + 'index.js');

/** Joue une partie : pick[p] choisit le coup du joueur p. */
function playOut(G, s, pick, limit = 400) {
  for (let n = 0; n < limit; n++) {
    const w = G.winner(s);
    if (w !== undefined) return { w, s, n };
    const moves = G.moves(s), before = JSON.stringify(s.b ?? s.lines ?? s.marks);
    assert.ok(moves.length, 'un coup est toujours possible tant que la partie dure');
    const mv = pick[s.turn](s, moves), next = G.play(s, mv);
    assert.equal(JSON.stringify(s.b ?? s.lines ?? s.marks), before, 'play ne modifie pas la position');
    s = next;
  }
  assert.fail('partie sans fin');
}
const random = rnd => (_, moves) => moves[Math.floor(rnd() * moves.length)];

for (const [name, G, init, depth] of [
  ['morpion', morpion, turn => morpion.initial(turn, false), 7],
  ['morpion court', morpion, turn => morpion.initial(turn, true), 5],
  ['carrés', carres, turn => carres.initial(turn), 2],
  ['dames', dames, turn => dames.initial(turn), 4],
  ['reversi', reversi, turn => reversi.initial(turn), 3],
]) test(`${name} : les parties se terminent, et l’indice joue bien`, t => {
  const rnd = seeded(5);
  for (let i = 0; i < 40; i++) playOut(G, init(i % 2), [random(rnd), random(rnd)]);
  let won = 0, slow = 0;
  for (let i = 0; i < 10; i++) {
    const smart = s => { const t0 = performance.now(), mv = best(G, s, depth); slow = Math.max(slow, performance.now() - t0); return mv; };
    if (playOut(G, init(i % 2), [smart, random(rnd)]).w === 0) won++;
  }
  t.diagnostic(`${won}/10 contre le hasard, ${Math.round(slow)} ms au plus par indice`);
  assert.ok(won >= 7);
});

test('morpion : deux joueurs parfaits font égalité', () => {
  const perfect = s => best(morpion, s, 9);
  assert.equal(playOut(morpion, morpion.initial(0, false), [perfect, perfect]).w, null);
});

test('carrés : fermer un carré le donne et fait rejouer', () => {
  let s = carres.initial(0);
  for (const e of [0, 5, 30]) s = carres.play(s, e);
  assert.equal(s.turn, 1);
  s = carres.play(s, 31);
  assert.equal(s.turn, 1);
  assert.equal(carres.count(s, 1), 1);
  assert.equal(EDGES, 60);
});

test('dames : prise obligatoire, rafle, promotion et dame à distance', () => {
  const empty = () => ({ b: Array(64).fill(0), turn: 0, chain: -1, quiet: 0 });
  let s = empty();
  s.b[49] = 1; s.b[42] = 2; s.b[28] = 2; s.b[62] = 1;
  assert.deepEqual(dames.moves(s), [{ from: 49, to: 35, cap: 42 }]);
  s = dames.play(s, dames.moves(s)[0]);
  assert.equal(s.turn, 0, 'la rafle continue');
  s = dames.play(s, dames.moves(s)[0]);
  assert.equal(dames.count(s, 1), 0);
  assert.equal(dames.winner(s), 0);
  s = empty(); s.b[8] = 1; s.b[62] = 2;
  s = dames.play(s, { from: 8, to: 1, cap: -1 });
  assert.equal(s.b[1], 3);
  s = empty(); s.b[56] = 3; s.b[35] = 2;
  assert.deepEqual(dames.moves(s).map(m => m.to), [28, 21, 14, 7]);
  const start = dames.initial(0, [0, 3]);
  assert.deepEqual([dames.count(start, 0), dames.count(start, 1)], [12, 9]);
  assert.ok(start.b.every((q, i) => !q || (((i >> 3) + i) % 2 && [0, 1].includes(owner(q)))));
});

test('reversi : quatre premiers coups possibles, et les pions se retournent', () => {
  const s = reversi.initial(0);
  assert.deepEqual([...reversi.moves(s)].sort((a, b) => a - b), [19, 26, 37, 44]);
  const n = reversi.play(s, 19);
  assert.deepEqual([reversi.count(n, 0), reversi.count(n, 1), n.turn], [4, 1, 1]);
});

test('calcul : réponses justes, quatre choix différents, petits nombres pour l’enfant', () => {
  const rnd = seeded(8);
  for (let i = 0; i < 4000; i++) {
    const child = i % 2 === 0, q = question(child, rnd);
    const [a, op, b] = q.text.split(' ');
    const good = { '+': +a + +b, '−': a - b, '×': a * b, '÷': a / b }[op];
    assert.equal(q.answer, good, q.text);
    assert.equal(new Set(q.choices).size, 4);
    assert.ok(q.choices.includes(good) && q.choices.every(v => Number.isInteger(v) && v >= 0));
    if (child) assert.ok(good <= 18 && (op === '+' || op === '−'));
  }
});

test('tanks : labyrinthes symétriques et entièrement accessibles', () => {
  const rnd = seeded(2);
  for (const rows of [7, 8, 9, 10]) for (let i = 0; i < 100; i++) {
    const z = makeMaze(rows, rnd);
    assert.equal(reachable(z), rows * COLS);
    for (let r = 0; r < rows; r++) for (let c = 0; c < COLS - 1; c++) assert.equal(z.right[r][c], z.right[rows - 1 - r][COLS - 2 - c]);
  }
});

test('serpents : mur, corps et demi-tour', () => {
  const a = new Arena(18, 40), n = a.snakes[0].path[0][1];
  a.steer(0, DIRS.down);
  assert.equal(a.snakes[0].queue.length, 0, 'pas de demi-tour');
  let ticks = 0, dead = [];
  while (!dead.length) { dead = a.tick(); ticks++; }
  assert.deepEqual([dead, ticks], [[0, 1], n + 1]);
  for (const through of [false, true]) {
    const b = new Arena(18, 40, [through, false]);
    for (let i = 0; i < 3; i++) b.tick();
    for (const d of [DIRS.right, DIRS.down, DIRS.left]) { b.steer(0, d); dead = b.tick(); }
    assert.deepEqual(dead, through ? [] : [0]);
  }
});

/** Deux joueurs qui touchent l'écran au hasard ; compte les manches gagnées. */
function taps(id, levels, seconds, every) {
  const h = 850, wins = [0, 0], rnd = seeded(3);
  let over = false, round = 0;
  const m = {
    w: 400, h, phase: 'play', isChild: p => levels[p] === 'child', sfx() {}, buzz() {}, burst() {},
    toSide: (p, q) => (p ? { x: 400 - q.x, y: h / 2 - q.y } : { x: q.x, y: q.y - h / 2 }),
    win(p) { if (!over && p !== null) wins[p]++; over = true; },
  };
  const game = GAMES.find(g => g.id === id).create(m);
  game.start(0);
  const held = [null, null];
  for (let i = 0; i < seconds * 120; i++) {
    for (const p of [0, 1]) if ((i + p * 7) % every === 0) {
      if (held[p]) { game.up?.(p, held[p]); held[p] = null; }
      const pt = { id: p, x: rnd() * 400, y: (rnd() * h) / 2 + (p ? 0 : h / 2) };
      game.down(p, { ...pt });
      pt.x += (rnd() - 0.5) * 160; pt.y += (rnd() - 0.5) * 60 + (id === 'canons' ? (p ? -90 : 90) : 0);
      if (id === 'canons' || rnd() < 0.7) game.move?.(p, { ...pt });
      held[p] = pt;
    }
    game.update(1 / 120);
    if (over) { over = false; held.fill(null); game.start(++round); }
  }
  return wins;
}
for (const [id, every, seconds, edge] of [['taupes', 18, 3000, 1.3], ['couteaux', 60, 3000, 1.3], ['canons', 60, 12000, 1.15], ['tanks', 30, 6000, 1.15], ['serpents', 40, 3000, 1.05]]) {
  test(`${id} : les deux camps marquent, et le niveau Enfant aide`, t => {
    const even = taps(id, ['adult', 'adult'], seconds, every), kid = taps(id, ['child', 'adult'], seconds, every);
    t.diagnostic(`adulte/adulte ${even}, enfant/adulte ${kid}`);
    assert.ok(Math.min(...even) >= 8);
    assert.ok(kid[0] > kid[1] * edge, `enfant ${kid[0]}, adulte ${kid[1]}`);
  });
}
