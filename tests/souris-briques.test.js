import test from 'node:test';
import assert from 'node:assert/strict';
const { seeded } = await import('../app/src/main/assets/www/js/engine.js');
const { COLS, makeMaze, Pantry } = await import('../app/src/main/assets/www/js/games/souris-logic.js');
const { Wall, COLS: BC, ROWS: BR } = await import('../app/src/main/assets/www/js/games/briques-logic.js');
const DT = 1 / 120;

test('souris : labyrinthe symétrique, accessible et sans cul-de-sac', () => {
  const rnd = seeded(1);
  for (const rows of [15, 16, 19, 21]) for (let k = 0; k < 40; k++) {
    const z = makeMaze(rows, rnd);
    z.open.forEach((o, i) => {
      assert.ok(o.filter(Boolean).length >= 2);
      o.forEach((v, d) => {
        assert.equal(v, z.open[z.n - 1 - i][(d + 2) % 4]);
        if (v) assert.ok(z.open[z.next(i, d)][(d + 2) % 4]);
      });
    });
    const seen = new Set([0]), todo = [0];
    for (const i of todo) z.open[i].forEach((v, d) => { const j = z.next(i, d); if (v && !seen.has(j)) { seen.add(j); todo.push(j); } });
    assert.equal(seen.size, rows * COLS);
  }
});

/** Souris automatique : va vers la miette la plus proche en évitant les chats de près. */
function graze(s, p, goals) {
  const o = s.mice[p], { open, next, n } = s.maze;
  const here = o.moving ? next(o.cell, o.dir) : o.cell; // prépare le virage suivant
  const cats = s.cats.map(c => s.spread(c.cell)), far = i => (o.power > 0 ? 9 : Math.min(...cats.map(d => d[i])));
  const from = s.spread(here);
  let goal = goals[p] ?? -1; // garde son but tant qu'il tient
  if (goal < 0 || !s.food[goal] || far(goal) <= 2) goal = -1;
  if (goal < 0) for (let i = 0; i < n; i++) if (s.food[i] && far(i) > 2 && (goal < 0 || from[i] < from[goal])) goal = i;
  goals[p] = goal;
  const d = goal < 0 ? null : s.spread(goal), ways = [0, 1, 2, 3].filter(k => open[here][k]);
  const rank = k => { const j = next(here, k); return (d ? d[j] : 0) + (far(j) < 2 ? 40 : 0) + (k === (o.dir + 2) % 4 ? 3 : 0); };
  s.steer(p, ways.reduce((a, b) => (rank(b) < rank(a) ? b : a)));
}
test('souris : manches qui finissent, et le niveau Enfant aide', t => {
  const run = child => {
    const rnd = seeded(5), wins = [0, 0], seen = {};
    let time = 0;
    for (let k = 0; k < 60; k++) {
      const s = new Pantry(17, child, rnd), goals = [];
      let w, i = 0;
      while ((w = s.winner()) === undefined) {
        // Un joueur moyen décide 5 fois par seconde et se trompe parfois.
        if (i++ % 24 === 0) for (const p of [0, 1]) rnd() < 0.15 ? s.steer(p, Math.floor(rnd() * 4)) : graze(s, p, goals);
        for (const e of s.tick(DT)) seen[e.type] = (seen[e.type] ?? 0) + 1;
        for (const o of [...s.mice, ...s.cats]) if (o.moving) assert.ok(s.maze.open[o.cell][o.dir], 'jamais à travers un mur');
      }
      time += s.time;
      if (w !== null) wins[w]++;
    }
    return { wins, seen, time: time / 60 };
  };
  const even = run([false, false]), kid = run([true, false]);
  t.diagnostic(`adulte/adulte ${JSON.stringify(even)}`); t.diagnostic(`enfant/adulte ${JSON.stringify(kid)}`);
  assert.ok(even.time > 20 && even.time < 75);
  assert.ok(even.seen.caught && even.seen.chase);
  assert.ok(Math.min(...even.wins) >= 12 && kid.wins[0] > kid.wins[1] * 1.3);
});

test('briques : le mur tombe, et le niveau Enfant aide', t => {
  const run = (child, h) => {
    const rnd = seeded(7), wins = [0, 0], seen = {};
    let time = 0;
    for (let k = 0; k < 60; k++) {
      const s = new Wall(400, h, child, rnd), aim = [0, 0];
      let w, i = 0;
      while ((w = s.winner()) === undefined) {
        for (const p of [0, 1]) {
          if (i % 60 === 0) aim[p] = (rnd() - 0.5) * 95;
          const b = s.balls.filter(q => q.on === null && (p ? q.dy < 0 : q.dy > 0)).sort((a, c) => (p ? a.y - c.y : c.y - a.y))[0];
          const x = s.pads[p].x, to = b ? b.x + aim[p] : 200;
          s.move(p, x + Math.max(-420 * DT, Math.min(420 * DT, to - x)));
        }
        i++;
        for (const e of s.tick(DT)) seen[e.type] = (seen[e.type] ?? 0) + 1;
        for (const b of s.balls) assert.ok(b.on !== null || (b.x >= 0 && b.x <= 400 && b.speed <= 560 && Math.abs(b.dy) > 0.2));
        assert.ok(s.balls.filter(b => !b.extra).length === 2);
      }
      time += s.time;
      if (w !== null) wins[w]++;
    }
    return { wins, seen, time: time / 60 };
  };
  for (const h of [640, 850]) {
    const even = run([false, false], h), kid = run([true, false], h);
    t.diagnostic(`${h} adulte/adulte ${JSON.stringify(even)}`); t.diagnostic(`${h} enfant/adulte ${JSON.stringify(kid)}`);
    assert.ok(even.time > 15 && even.time < 75);
    assert.ok(Math.min(...even.wins) >= 12 && kid.wins[0] > kid.wins[1] * 1.3);
  }
  assert.equal(new Wall(400, 800, [false, false], seeded(1)).bricks.length, BC * BR);
});
