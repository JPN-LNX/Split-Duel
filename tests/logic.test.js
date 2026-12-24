import test from 'node:test';
import assert from 'node:assert/strict';
const dir = '../app/src/main/assets/www/js/games/';
const { emptyBoard, lineFrom, bestMove, canPlay } = await import(dir + 'align-logic.js');
const { makeCourse, makeRunner, press, stepRunner, speedAt, flipTime, BODY } = await import(dir + 'race-logic.js');
const { Board, COLS, ROWS } = await import(dir + 'blocks-logic.js');
const { GAMES } = await import(dir + 'index.js');

test('chaque jeu du menu est complet', () => {
  assert.equal(new Set(GAMES.map(g => g.id)).size, GAMES.length);
  for (const g of GAMES) {
    for (const k of ['id', 'name', 'rules', 'childHelp']) assert.equal(typeof g[k], 'string', `${g.id}.${k}`);
    assert.match(g.icon('#111', '#fff', '#f00'), /^<.*#f00/s, `${g.id}.icon`);
    assert.ok(g.target > 0);
    assert.equal(typeof g.create, 'function');
  }
});

const fill = moves => { const b = emptyBoard(); for (const [c, p] of moves) b[c].push(p); return b; };

test('quatre en ligne : horizontale, verticale, diagonales', () => {
  assert.equal(lineFrom(fill([[0, 1], [1, 1], [2, 1], [3, 1]]), 3).length, 4);
  assert.equal(lineFrom(fill([[2, 0], [2, 0], [2, 0], [2, 0]]), 2).length, 4);
  assert.equal(lineFrom(fill([[0, 0], [1, 1], [1, 0], [2, 1], [2, 1], [2, 0], [3, 1], [3, 1], [3, 1], [3, 0]]), 3).length, 4);
  assert.equal(lineFrom(fill([[3, 0], [2, 1], [2, 0], [1, 1], [1, 1], [1, 0], [0, 1], [0, 1], [0, 1], [0, 0]]), 0).length, 4);
  assert.equal(lineFrom(fill([[0, 1], [1, 1], [2, 1]]), 2), null);
});

test('quatre en ligne : l’indice gagne ou bloque', () => {
  const b = fill([[0, 1], [1, 1], [2, 1]]);
  assert.equal(bestMove(b, 1), 3);
  assert.equal(bestMove(b, 0), 3);
  assert.equal(b.flat().length, 3, 'la grille n’est pas modifiée');
  const full = emptyBoard(); full[3] = [0, 1, 0, 1, 0, 1];
  assert.ok(canPlay(full, bestMove(full, 0)));
});

test('course : tout parcours est franchissable, adulte comme enfant', () => {
  for (const height of [184, 270]) for (const pace of [1, 0.76]) for (let seed = 0; seed < 60; seed++) {
    const course = makeCourse(seed, height), r = makeRunner(1, pace);
    for (let t = 0; t < 90; t += 1 / 120) {
      // Joueur parfait : change de bord dès que l'obstacle d'en face est passé.
      const next = course.ensure(r.d + 700).find(o => o.x + o.w > r.d - BODY);
      if (r.grounded && next?.side === r.side && next.x - r.d < speedAt(r.d) * (flipTime(height) + 0.12) + BODY * 2) press(r);
      assert.notEqual(stepRunner(r, course, height, 1 / 120), 'hit', `graine ${seed}, ${t.toFixed(1)} s`);
    }
  }
});

test('course : sans toucher l’écran, on finit par tomber', () => {
  const course = makeCourse(1, 250), r = makeRunner(1, 1);
  let hit = false;
  for (let t = 0; t < 60 && !hit; t += 1 / 120) hit = stepRunner(r, course, 250, 1 / 120) === 'hit';
  assert.ok(hit);
});

test('blocs : ligne complétée, attaque et annulation', () => {
  const b = new Board(3);
  b.grid[ROWS - 1].fill(1); b.grid[ROWS - 2].fill(1);
  b.grid[ROWS - 1][0] = b.grid[ROWS - 2][0] = 0;
  b.piece = { kind: 0, cells: [[0, 0], [0, 1]], x: 0, y: 0 };
  b.pending = 0;
  assert.deepEqual(b.drop(), { cleared: 2, attack: 1 });
  assert.ok(b.grid.flat().every(c => !c));
  const c = new Board(3);
  c.pending = 2; c.drop();
  assert.equal(c.pending, 0);
  assert.equal(c.grid[ROWS - 1].filter(Boolean).length, COLS - 1);
});

test('blocs : même suite de pièces, et partie qui se termine', () => {
  const a = new Board(9), b = new Board(9);
  let n = 0;
  while (!a.over && n++ < 200) { assert.equal(a.piece.kind, b.piece.kind); a.drop(); b.drop(); }
  assert.ok(a.over && b.over);
});

test('blocs : tourner quatre fois ramène la pièce, sans sortir de la grille', () => {
  for (let seed = 0; seed < 40; seed++) {
    const b = new Board(seed);
    b.fall(); b.fall();
    const start = JSON.stringify(b.piece.cells.map(String).sort());
    for (let i = 0; i < 4; i++) assert.ok(b.rotate());
    assert.equal(JSON.stringify(b.piece.cells.map(String).sort()), start);
    for (let i = 0; i < 12; i++) { b.move(1); b.rotate(); }
    assert.ok(b.fits(b.piece));
  }
});

/** Fait jouer deux joueurs au hasard et compte les manches gagnées par chacun. */
function simulate(id, levels, seconds, h) {
  const wins = [0, 0];
  let round = 0, over = false;
  const m = {
    w: 400, h, phase: 'play', isChild: p => levels[p] === 'child',
    sfx() {}, buzz() {}, burst() {}, win(p) { wins[p]++; over = true; },
  };
  const game = GAMES.find(g => g.id === id).create(m);
  game.start(0);
  const aim = [0, 1].map(p => ({ id: p, x: 200, y: p ? 120 : h - 120 }));
  aim.forEach((pt, p) => game.down(p, pt));
  for (let i = 0; i < seconds * 120; i++) {
    if (i % 24 === 0) aim.forEach((pt, p) => {
      if (id === 'sumo') { // chacun fonce sur l'autre, en visant plus ou moins bien
        const me = game.fighters[p], foe = game.fighters[1 - p];
        const a = Math.atan2((foe.y - h / 2) * 0.7 + h / 2 - me.y, (foe.x - 200) * 0.7 + 200 - me.x) + Math.random() - 0.5;
        pt.x = 200 + Math.cos(a) * 45; pt.y = (p ? 120 : h - 120) + Math.sin(a) * 45;
      } else {
        pt.x = Math.random() * 400; pt.y = (Math.random() * h) / 2 + (p ? 0 : h / 2);
      }
      game.move(p, { ...pt });
    });
    game.update(1 / 120);
    if (over) {
      over = false;
      game.start(++round);
      aim.forEach((pt, p) => { pt.x = 200; pt.y = p ? 120 : h - 120; game.down(p, { ...pt }); });
    }
  }
  return wins;
}

for (const id of ['pong', 'hockey', 'sumo']) test(`${id} : les deux camps marquent, et le niveau Enfant aide`, t => {
  const even = simulate(id, ['adult', 'adult'], 3000, 850);
  const kid = simulate(id, ['child', 'adult'], 3000, 850);
  t.diagnostic(`adulte/adulte ${even}, enfant/adulte ${kid}`);
  assert.ok(Math.min(...even) > 10);
  assert.ok(kid[0] > kid[1] * 1.15, `enfant ${kid[0]}, adulte ${kid[1]}`);
});
