// Les six jeux d'arcade, joués par des joueurs automatiques moyens.
import test from 'node:test';
import assert from 'node:assert/strict';
const { seeded } = await import('../app/src/main/assets/www/js/engine.js');
const { GAMES } = await import('../app/src/main/assets/www/js/games/index.js');
const { Sheet, COLS, R } = await import('../app/src/main/assets/www/js/games/bulles-logic.js');
const W = 400, DT = 1 / 120;

/** Joue rounds manches ; bot(c) reçoit { p, state, m, rnd, tap, hold, free, mem } tous les every pas. */
function duel(id, levels, { rounds, every, h = 760, limit = 200 }, bot) {
  const real = Math.random, rnd = Math.random = seeded(11);
  try {
    const wins = [0, 0], lengths = [];
    let done = null, draws = 0;
    const m = {
      w: W, h, phase: 'play', isChild: p => levels[p] === 'child', sfx() {}, buzz() {},
      burst(x, y) { assert.ok(Number.isFinite(x + y)); },
      toSide: (p, q) => (p ? { x: W - q.x, y: h / 2 - q.y } : { x: q.x, y: q.y - h / 2 }),
      win(p) { assert.equal(done, null); done = p ?? 'nul'; },
    };
    const game = GAMES.find(g => g.id === id).create(m);
    const out = (p, q) => (p ? { x: W - q.x, y: h / 2 - q.y } : { x: q.x, y: h / 2 + q.y }); // du joueur vers l'écran
    for (let k = 0; k < rounds; k++) {
      game.start(k); done = null;
      const held = [null, null], mem = [{}, {}];
      let i = 0;
      for (; done === null; i++) {
        assert.ok(i < limit * 120, `${id} : manche sans fin`);
        if (i % every === 0) for (const p of [0, 1]) bot({
          p, m, rnd, state: game.state, mem: mem[p], time: i * DT,
          /** Pose ou déplace le doigt principal (repère de l'écran). */
          hold(x, y) { const pt = { id: p, x, y }; if (held[p]) game.move?.(p, pt); else game.down(p, pt); held[p] = pt; },
          free() { if (held[p]) game.up?.(p, held[p]); held[p] = null; },
          tap(q, id2 = 2 + p) { const pt = { id: id2, ...out(p, q) }; game.down(p, pt); game.up?.(p, pt); },
          out: q => out(p, q),
        });
        game.update(DT);
      }
      lengths.push(i * DT);
      if (done === 'nul') draws++; else wins[done]++;
    }
    lengths.sort((a, b) => a - b);
    return { wins, draws, median: +lengths[rounds >> 1].toFixed(1), max: +lengths.at(-1).toFixed(1) };
  } finally { Math.random = real; }
}

const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const BOTS = {
  asteroides: [{ rounds: 80, every: 12 }, ({ p, state, m, rnd, hold, tap }) => {
    const o = state.ships[p], e = state.ships[1 - p];
    const near = (a, b, n) => ((b - a + n * 1.5) % n) - n / 2;
    const dx = near(o.x, e.x, W), dy = near(o.y, e.y, m.h), d = Math.hypot(dx, dy);
    const a = Math.atan2(dy + (e.vy - o.vy) * (d / 340), dx + (e.vx - o.vx) * (d / 340)) + (rnd() - 0.5) * 0.9;
    const push = d > 150 && rnd() < 0.5 ? 40 : 15, x = p ? 200 : 200, y = p ? 120 : m.h - 120;
    // Le doigt repart du centre : la manette se recentre d'elle-même.
    hold(x, y); hold(x + Math.cos(a) * push, y + Math.sin(a) * push);
    if (Math.abs(turn(a - o.a)) < 0.4 && d < 330 && rnd() < 0.4) tap({ x: 60, y: 200 });
  }],
  bombes: [{ rounds: 60, every: 10, limit: 260 }, ({ p, state, rnd, hold, free, tap, m, mem }) => {
    const { grid, men, bombs, fire, gifts, reach, step, near } = state, o = men[p], here = near(o), foe = near(men[1 - p]);
    const danger = new Set([...bombs.flatMap(reach), ...fire.map(f => f.i)]);
    const open = i => i >= 0 && grid[i] === 0 && !bombs.some(b => b.i === i);
    const flood = (from, bad) => {
      const d = new Map([[from, 0]]), first = new Map([[from, -1]]), todo = [from];
      for (const i of todo) for (let n = 0; n < 4; n++) { const k = (n + p * 2) % 4, j = step(i, k); if (!open(j) || d.has(j) || bad?.has(j)) continue; d.set(j, d.get(i) + 1); first.set(j, i === from ? k : first.get(i)); todo.push(j); }
      return { todo, first, d };
    };
    let dir = -1;
    const flames = new Set(fire.map(f => f.i));
    if (danger.has(here)) { const { todo, first } = flood(here, flames), i = todo.find(j => !danger.has(j)); dir = i === undefined ? -1 : first.get(i); }
    else {
      const mine = new Set(reach({ i: here, range: o.range }));
      const target = [0, 1, 2, 3].some(k => grid[step(here, k)] === 2) || mine.has(foe);
      if (target && o.t < 0.1 && bombs.filter(b => b.p === p).length < o.max && flood(here).todo.some(i => !mine.has(i) && !danger.has(i)) && rnd() < 0.8) tap({ x: 100, y: 200 });
      else {
        const { todo, first } = flood(here, danger);
        const goal = todo.find(i => gifts.has(i)) ?? todo.find(i => i !== here && (i === foe || [0, 1, 2, 3].some(k => grid[step(i, k)] === 2 || step(i, k) === foe)));
        dir = goal === undefined || goal === here ? -1 : first.get(goal);
        if (rnd() < 0.12) dir = Math.floor(rnd() * 4);
        if (dir >= 0 && danger.has(step(here, dir))) dir = -1;
      }
    }
    free();
    if (dir < 0) return;
    const x = 200, y = p ? 100 : m.h - 100, v = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir];
    hold(x, y); hold(x + v[0] * 30, y + v[1] * 30);
  }],
  envahisseurs: [{ rounds: 50, every: 24 }, ({ p, state, rnd, hold, m, out }) => {
    const o = state[p], base = m.h / 2 - 34, bolt = o.bolts.find(k => Math.abs(k.x - o.x) < 34 && base - k.y < 110 && k.y < base);
    const f = [...o.foes].sort((a, b) => (b.y + (b.dive ? 70 : 0)) - (a.y + (a.dive ? 70 : 0)))[0];
    let x = f ? f.x + (rnd() - 0.5) * 46 : 200;
    if (bolt && rnd() < 0.75) x = bolt.x + (bolt.x > o.x ? -48 : 48);
    const q = out({ x: o.x + Math.max(-60, Math.min(60, x - o.x)), y: 200 });
    hold(q.x, q.y);
  }],
  bulles: [{ rounds: 30, every: 72 }, ({ p, state, rnd, hold, free, out }) => {
    const { s, gun, x: X, top } = state, o = s[p];
    if (o.fly) return;
    let best = null;
    for (let a = 0.3; a < 2.85; a += 0.09) {
      let x = gun.x, y = gun.y, dx = Math.cos(a), dy = -Math.sin(a);
      while (!o.sheet.touches(x - X, y - top)) { x += dx * 8; y += dy * 8; if (x < X + R || x > W - X - R) dx = -dx; }
      const [c, r] = o.sheet.slot(x - X, y - top), old = o.sheet.get(c, r);
      const row = (o.sheet.grid[r] ??= []); row[c] = o.now;
      const n = o.sheet.group(c, r, true).length;
      row[c] = old; if (!row.some(q => q >= 0)) o.sheet.grid.length = Math.min(o.sheet.grid.length, r);
      const v = (n > 2 ? 6 + n : n) - r * 1.6;
      if (!best || v > best.v) best = { v, a };
    }
    const a = best.a + (rnd() - 0.5) * 0.08, q = out({ x: gun.x + Math.cos(a) * 120, y: gun.y - Math.sin(a) * 120 });
    hold(q.x, q.y); free();
  }],
  flipper: [{ rounds: 160, every: 6 }, ({ p, state, rnd, hold, free, m, out, mem }) => {
    const b = m.toSide(p, state.ball), y = state.line - state.mid;
    if (mem.until > 0) { mem.until--; if (!mem.until) free(); return; }
    // Bat quand la bille arrive à portée, avec un peu d'avance ou de retard.
    if (b.y > y - 26 && b.y < y + 34 && rnd() < 0.45) { const q = out({ x: b.x < 200 ? 80 : 320, y: 250 }); hold(q.x, q.y); mem.until = 3; }
  }],
  chevaliers: [{ rounds: 400, every: 14 }, ({ p, state, rnd, tap }) => {
    const o = state.s[p], e = state.s[1 - p], dx = ((e.x - o.x + W * 1.5) % W) - W / 2;
    const above = e.y - o.y; // positif : je suis plus haut
    if (above > 20 && Math.abs(dx) < 60 && o.vy >= 0) return; // il se laisse tomber dessus
    if (above < 34 && rnd() < 0.5 || o.y > state.lava - 70 || rnd() < 0.08) tap({ x: (dx > 0) === (above > -10) ? 320 : 80, y: 200 });
  }],
};
for (const [id, [o, bot]] of Object.entries(BOTS)) {
  test(`${id} : les manches finissent, équilibrées, et le niveau Enfant aide`, t => {
    const even = duel(id, ['adult', 'adult'], o, bot), kid = duel(id, ['child', 'adult'], o, bot), flip = duel(id, ['adult', 'child'], { ...o, h: 640 }, bot);
    t.diagnostic(`adulte/adulte ${JSON.stringify(even)}`); t.diagnostic(`enfant/adulte ${JSON.stringify(kid)}`); t.diagnostic(`adulte/enfant 640 ${JSON.stringify(flip)}`);
    assert.ok(Math.min(...even.wins) > o.rounds * 0.25, 'équilibre');
    assert.ok(kid.wins[0] > kid.wins[1] * 1.2 && flip.wins[1] > flip.wins[0] * 1.2, 'aide');
    assert.ok(even.median > (o.rounds > 100 ? 2.5 : 5) && even.median < 100, 'durée');
  });
}

test('bulles : pose, éclatement et bulles décrochées', () => {
  const s = new Sheet(9, 5, seeded(4), 0);
  s.grid = [[0, 0, 1, 2, 2, 1, 1, 0, 0, 1].slice(0, s.wide(0))];
  assert.deepEqual(s.place(0, 1, 3), []);
  const hit = s.place(0, 0, 0); // ne change rien d'autre que le groupe
  assert.equal(hit.length, 0);
  const rnd = seeded(5);
  for (let k = 0; k < 300; k++) {
    const q = new Sheet(12, 4, rnd, 3);
    for (let i = 0; i < 25; i++) {
      const at = q.slot(rnd() * COLS * 2 * R, rnd() * 200);
      assert.ok(q.get(...at) < 0 && at[0] < q.wide(at[1]));
      const before = q.grid.flat().filter(v => v >= 0).length, pop = q.place(...at, Math.floor(rnd() * 4)).length;
      assert.equal(q.grid.flat().filter(v => v >= 0).length, before + 1 - pop);
      if (rnd() < 0.2) q.push();
    }
  }
});
