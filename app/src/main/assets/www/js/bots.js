// Le téléphone aux jeux d'action : il regarde l'état du jeu et pose de faux doigts, comme un joueur.
// Il passe donc par les mêmes règles et les mêmes limites que lui. Les jeux de plateau ont leur propre recherche (search.js).
import { W, clamp } from './engine.js';
import { gapOf } from './games/couteaux.js';
import { speedAt, BODY, flipTime } from './games/race-logic.js';
import { exits } from './games/tanks-logic.js';
import { COLS as BCOLS, ROWS as BROWS, turn as turned } from './games/blocks-logic.js';
import { R as BUBBLE } from './games/bulles-logic.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const LEVELS = ['easy', 'medium', 'hard'];

/**
 * Chaque robot : [secondes entre deux décisions, décision(c)].
 * c.pick(facile, moyen, difficile) règle le niveau ; c.miss(x) tire une erreur entre -x et x.
 * Les points sont dans le repère de l'écran, sauf ceux de c.tap, vus par le joueur.
 */
const BOTS = {
  pong: [1 / 60, c => {
    const { x, ball } = c.state, { mem, p } = c, coming = p ? ball.dy < 0 : ball.dy > 0;
    if (mem.dir !== ball.dy) { mem.dir = ball.dy; mem.off = c.miss(c.pick(72, 54, 40)); }
    let to = W / 2;
    if (coming) {
      to = ball.x;
      if (c.level === 2) { // il prévoit les rebonds sur les bords
        const far = Math.abs((p ? 74 : c.m.h - 74) - ball.y);
        to = Math.abs(((ball.x + (ball.dx / Math.abs(ball.dy)) * far) % (2 * W) + 2 * W) % (2 * W));
        if (to > W) to = 2 * W - to;
      }
      to += mem.off;
    }
    const step = c.pick(170, 250, 370) / 60;
    c.hold(x[p] + clamp(to - x[p], -step, step), p ? 90 : c.m.h - 90);
  }],
  hockey: [1 / 60, c => {
    const { mallets, puck, reach } = c.state, { p, m, mem } = c, k = mallets[p], back = p ? -1 : 1; // back : vers son but
    const goal = p ? 0 : m.h, mine = p ? puck.y < m.h / 2 + 8 : puck.y > m.h / 2 - 8; // le palet de l'engagement est à tout le monde
    if ((mem.t = (mem.t ?? 0) - 1) < 0) { mem.t = 30; mem.off = c.miss(c.pick(60, 42, 24)); }
    let x = W / 2 + clamp(puck.x - W / 2, -70, 70) * c.pick(0.6, 0.85, 1) + mem.off, y = goal - back * 78;
    const behind = (k.y - puck.y) * back > reach[p] * 0.4, side = (mem.side ??= c.rnd() < 0.5 ? -1 : 1);
    if (!mine) mem.side = undefined;
    const slow = Math.hypot(puck.vx, puck.vy) < c.pick(330, 480, 620);
    if (mine && slow) {
      if (behind) { // il frappe vers un coin du but
        const gx = W / 2 + side * 52 - puck.x, gy = goal - back * m.h - puck.y, n = Math.hypot(gx, gy), near = Math.hypot(k.x - puck.x, k.y - puck.y) < 74;
        const aim = near ? 24 : -56;
        x = puck.x + (gx / n) * aim + (near ? mem.off * 0.2 : 0); y = puck.y + (gy / n) * aim;
      }
      else { x = puck.x + (puck.x > W / 2 ? -1 : 1) * 62; y = puck.y + back * 62; }
    }
    const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, c.pick(200, 330, 520) * (mine && slow ? 1.35 : 0.8) / 60);
    c.hold(k.x + (dx / d) * v, k.y + (dy / d) * v);
  }],
  sumo: [0.1, c => {
    const { s, cx, cy, ring } = c.state, a = s[c.p], b = s[1 - c.p];
    const out = Math.hypot(a.x - cx, a.y - cy), d = Math.hypot(b.x - a.x, b.y - a.y);
    let dir = Math.atan2(b.y - a.y, b.x - a.x) + c.miss(c.pick(0.9, 0.5, 0.2));
    if (out > ring - 48 && d > 75) dir = Math.atan2(cy - a.y, cx - a.x);
    const push = c.pick(20, 32, 45);
    c.free(); c.hold(W / 2, c.p ? 90 : c.m.h - 90); c.hold(W / 2 + Math.cos(dir) * push, (c.p ? 90 : c.m.h - 90) + Math.sin(dir) * push);
    if (a.cool <= 0 && d < 105 && c.rnd() < c.pick(0.05, 0.15, 0.4)) c.tap({ x: 60, y: 200 });
  }],
  race: [1 / 60, c => {
    const { run, course, height } = c.state, r = run[c.p], v = speedAt(r.d) * r.pace, { mem } = c;
    if (!r.grounded || r.safe > 0.8) return;
    const list = course.ensure(r.d + 700), next = list.find(o => o.side === r.side && o.x + o.w > r.d - BODY);
    if (!next || next.x > r.d + v * 0.75) return;
    if (mem.o !== next) { mem.o = next; mem.fail = c.rnd() < c.pick(0.13, 0.05, 0.015); }
    // Il attend que l'autre bord soit libre à l'arrivée.
    const land = r.d + v * flipTime(height);
    const busy = list.some(o => o.side !== r.side && o.x < land + BODY * 1.6 && o.x + o.w > r.d - BODY * 1.4);
    if (!mem.fail && !busy) c.tap({ x: 200, y: 200 });
  }],
  taupes: [0.05, c => {
    const { s, at } = c.state, { mem } = c;
    if ((mem.t = (mem.t ?? 0) - 0.05) > 0) return;
    const o = s[c.p].up.find(q => !q.hit && !q.skip && q.t > (q.wait ??= c.pick(0.62, 0.47, 0.34) + c.miss(0.12)));
    if (!o) return;
    if (o.trap && c.rnd() > c.pick(0.12, 0.05, 0.01)) { o.skip = true; return; }
    c.tap(at(o.c)); mem.t = c.pick(0.4, 0.25, 0.15);
  }],
  couteaux: [1 / 60, c => {
    const { angle, spin, stuck, ready, flight } = c.state, { mem } = c;
    mem.t = (mem.t ?? c.pick(1.2, 0.7, 0.4)) - 1 / 60;
    if (mem.t > 0 || !ready[c.p]) return;
    const a = (c.p ? -Math.PI / 2 : Math.PI / 2) - (angle + spin * flight) + (mem.off ??= c.miss(c.pick(0.2, 0.1, 0.03)));
    if (stuck.some(k => gapOf(k.a, a) < 0.23)) return;
    c.tap({ x: 200, y: 200 });
    mem.t = c.pick(1.25, 0.75, 0.42) * (0.7 + c.rnd() * 0.6); mem.off = undefined;
  }],
  canons: [0.1, c => {
    const { x, y, load, power, at, flight } = c.state, { p, mem } = c, e = 1 - p;
    if (load[p] > 0) { mem.t = c.pick(1.3, 0.7, 0.3) * (0.7 + c.rnd() * 0.6); return; }
    if ((mem.t = (mem.t ?? c.pick(1.6, 1, 0.6)) - 0.1) > 0) return;
    const off = c.pick(105, 70, 45), dx = at(e, flight) + c.miss(off) - x[p], dy = y[e] + c.miss(off) - y[p];
    const px = W / 2, py = p ? 180 : c.m.h - 180;
    c.hold(px, py); c.hold(px - dx / power, py - dy / power); c.free();
    mem.t = 0.5;
  }],
  tanks: [0.08, c => {
    const { tanks, shots, grid, blocked, cell, near } = c.state, { p, mem, rnd } = c, o = tanks[p], e = tanks[1 - p];
    const d = Math.hypot(e.x - o.x, e.y - o.y);
    let clear = true;
    for (let k = 10; k < d; k += 10) if (blocked(o.x + ((e.x - o.x) * k) / d, o.y + ((e.y - o.y) * k) / d, 6)) { clear = false; break; }
    let a, push = c.pick(24, 32, 40);
    const shot = c.level && shots.find(s => {
      const dx = o.x - s.x, dy = o.y - s.y, along = (dx * s.vx + dy * s.vy) / 215;
      return along > 0 && along < 130 && Math.abs(dx * s.vy - dy * s.vx) / 215 < 24 && (s.p !== p || s.out);
    });
    if (shot && rnd() < c.pick(0, 0.5, 0.9)) { // il s'écarte du tir
      const side = Math.sign((o.x - shot.x) * -shot.vy + (o.y - shot.y) * shot.vx) || 1;
      a = Math.atan2(shot.vx * side, -shot.vy * side); push = 40;
    } else if (clear) {
      a = Math.atan2(e.y - o.y, e.x - o.x) + (mem.off = (mem.off ?? 0) * 0.8 + c.miss(c.pick(0.22, 0.12, 0.04)));
      if (d < 90) push = 12;
      if (Math.abs(wrap(a - o.a)) < 0.12 && rnd() < c.pick(0.1, 0.22, 0.45)) c.tapSoon = true;
    } else {
      const from = near(o), goal = near(e), back = new Map([[goal, goal]]), todo = [goal];
      for (const i of todo) for (const j of exits(grid, i)) if (!back.has(j)) { back.set(j, i); todo.push(j); }
      const q = cell(back.get(from) ?? goal), here = cell(from);
      // Il se recentre dans l'allée avant de tourner.
      const sideways = Math.abs(q.x - here.x) > 1 ? Math.abs(o.y - here.y) > 9 : Math.abs(o.x - here.x) > 9;
      const to = sideways ? here : q;
      a = Math.atan2(to.y - o.y, to.x - o.x);
    }
    const x = W / 2, y = p ? 100 : c.m.h - 100;
    c.free(); c.hold(x, y); c.hold(x + Math.cos(a) * push, y + Math.sin(a) * push);
    if (c.tapSoon) { c.tapSoon = false; c.tap({ x: 60, y: 200 }); }
  }],
  serpents: [0.04, c => {
    const arena = c.state, { p, mem } = c, s = arena.snakes[p];
    if (mem.path === s.path && mem.n === s.path.length) return;
    mem.path = s.path; mem.n = s.path.length;
    const [x, y] = s.path.at(-1), foe = arena.snakes[1 - p].path.at(-1);
    const room = (sx, sy, max) => { // cases encore libres devant lui
      if (arena.blocked(sx, sy, p)) return 0;
      const seen = new Set([sy * arena.cols + sx]), todo = [[sx, sy]];
      for (const [u, v] of todo) {
        if (seen.size >= max) break;
        for (const [i, j] of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]]) {
          const k = j * arena.cols + i;
          if (!seen.has(k) && !arena.blocked(i, j, p)) { seen.add(k); todo.push([i, j]); }
        }
      }
      return seen.size;
    };
    const [u, v] = s.dir, ways = [[u, v], [v, u], [-v, -u]];
    if (c.rnd() < c.pick(0.05, 0.015, 0)) return; // un instant d'inattention
    const value = ([i, j], n) => room(x + i, y + j, c.pick(8, 40, 400)) * 10 - (Math.abs(x + i - foe[0]) + Math.abs(y + j - foe[1])) * c.pick(0, 0.4, 1) + (n ? 0 : 4) + c.rnd() * c.pick(6, 4, 2);
    const best = ways.map((w, n) => [value(w, n), w]).sort((a, b) => b[0] - a[0])[0][1];
    if (best === ways[0]) return;
    c.free(); c.hold(W / 2, 200); c.hold(W / 2 + best[0] * 20, 200 + best[1] * 20);
  }],
  souris: [0.1, c => {
    const s = c.state, { p, mem, rnd } = c;
    if ((mem.t = (mem.t ?? 0) - 0.1) > 0) return;
    mem.t = c.pick(0.4, 0.2, 0.1);
    const o = s.mice[p], { open, next, n } = s.maze, here = o.moving ? next(o.cell, o.dir) : o.cell;
    const cats = s.cats.map(k => s.spread(k.cell)), far = i => (o.power > 0 ? 9 : Math.min(...cats.map(d => d[i]))), from = s.spread(here);
    let goal = mem.goal ?? -1; // il garde son but tant qu'il tient
    if (goal < 0 || !s.food[goal] || far(goal) <= 2) goal = -1;
    if (goal < 0) for (let i = 0; i < n; i++) if (s.food[i] && far(i) > 2 && (goal < 0 || from[i] < from[goal])) goal = i;
    mem.goal = goal;
    const d = goal < 0 ? null : s.spread(goal), ways = [0, 1, 2, 3].filter(k => open[here][k]);
    const rank = k => { const j = next(here, k); return (d ? d[j] : 0) + (far(j) < 2 ? 40 : 0) + (k === (o.dir + 2) % 4 ? 3 : 0); };
    const dir = rnd() < c.pick(0.3, 0.12, 0) ? ways[Math.floor(rnd() * ways.length)] : ways.reduce((a, b) => (rank(b) < rank(a) ? b : a));
    const [i, j] = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir];
    c.free(); c.hold(W / 2, 200); c.hold(W / 2 + i * 20, 200 + j * 20);
  }],
  briques: [1 / 60, c => {
    const s = c.state, { p, mem } = c;
    if ((mem.t = (mem.t ?? 0) - 1) <= 0) { mem.t = 30; mem.off = c.miss(c.pick(80, 58, 26)); }
    const b = s.balls.filter(q => q.on === null && (p ? q.dy < 0 : q.dy > 0)).sort((a, z) => (p ? a.y - z.y : z.y - a.y))[0];
    const x = s.pads[p].x, step = c.pick(230, 330, 480) / 60;
    c.hold(x + clamp((b ? b.x + mem.off : W / 2) - x, -step, step), p ? 90 : c.m.h - 90);
  }],
  asteroides: [0.1, c => {
    const { p, m, rnd } = c, o = c.state.ships[p], e = c.state.ships[1 - p], near = (a, b, n) => ((b - a + n * 1.5) % n) - n / 2;
    const dx = near(o.x, e.x, W), dy = near(o.y, e.y, m.h), d = Math.hypot(dx, dy);
    const a = Math.atan2(dy + (e.vy - o.vy) * (d / 340), dx + (e.vx - o.vx) * (d / 340)) + c.miss(c.pick(0.75, 0.42, 0.14));
    const push = d > 150 && rnd() < 0.5 ? 40 : 15, y = p ? 120 : m.h - 120;
    c.hold(W / 2, y); c.hold(W / 2 + Math.cos(a) * push, y + Math.sin(a) * push);
    if (Math.abs(wrap(a - o.a)) < 0.4 && d < 330 && rnd() < c.pick(0.13, 0.3, 0.6)) c.tap({ x: 60, y: 200 });
  }],
  bombes: [1 / 12, c => {
    const { p, m, rnd } = c, { grid, men, bombs, fire, gifts, reach, step, near } = c.state, o = men[p], here = near(o), foe = near(men[1 - p]);
    const danger = new Set([...bombs.flatMap(reach), ...fire.map(f => f.i)]);
    const open = i => i >= 0 && grid[i] === 0 && !bombs.some(b => b.i === i);
    const flood = (from, bad) => {
      const first = new Map([[from, -1]]), todo = [from];
      for (const i of todo) for (let n = 0; n < 4; n++) {
        const k = (n + p * 2) % 4, j = step(i, k);
        if (!open(j) || first.has(j) || bad?.has(j)) continue;
        first.set(j, i === from ? k : first.get(i)); todo.push(j);
      }
      return { todo, first };
    };
    let dir = -1;
    if (danger.has(here)) {
      const { todo, first } = flood(here, new Set(fire.map(f => f.i))), i = todo.find(j => !danger.has(j));
      dir = i === undefined || rnd() < c.pick(0.6, 0.25, 0) ? -1 : first.get(i);
    } else {
      // Il s'arrête sur une case avant de poser, sinon son élan l'emmène dans un cul-de-sac.
      const spot = o.t > 0 ? step(o.cell, o.dir) : o.cell, mine = new Set(reach({ i: spot, range: o.range }));
      const target = [0, 1, 2, 3].some(k => grid[step(spot, k)] === 2) || mine.has(foe);
      if (target && bombs.filter(b => b.p === p).length < o.max && flood(spot, danger).todo.some(i => !mine.has(i)) && rnd() < c.pick(0.12, 0.4, 0.9)) {
        if (o.t === 0) c.tap({ x: 100, y: 200 });
      } else {
        const { todo, first } = flood(here, danger);
        const goal = todo.find(i => gifts.has(i)) ?? todo.find(i => i !== here && (i === foe || [0, 1, 2, 3].some(k => grid[step(i, k)] === 2 || step(i, k) === foe)));
        dir = goal === undefined || goal === here ? -1 : first.get(goal);
        if (rnd() < c.pick(0.35, 0.15, 0.05)) dir = Math.floor(rnd() * 4);
        if (dir >= 0 && danger.has(step(here, dir)) && rnd() > c.pick(0.06, 0.02, 0)) dir = -1;
      }
    }
    c.free();
    if (dir < 0) return;
    const y = p ? 100 : m.h - 100, [i, j] = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir];
    c.hold(W / 2, y); c.hold(W / 2 + i * 30, y + j * 30);
  }],
  envahisseurs: [0.1, c => {
    const { p, m, rnd } = c, o = c.state[p], base = m.h / 2 - 34;
    const f = [...o.foes].sort((a, b) => b.y + (b.dive ? 70 : 0) - a.y - (a.dive ? 70 : 0))[0], step = c.pick(14, 24, 36);
    // Il vise là où l'envahisseur sera quand le tir arrivera.
    const speed = f && c.mem.f === f && Math.abs(f.x - c.mem.x) < 14 ? (f.x - c.mem.x) / 0.1 : 0;
    Object.assign(c.mem, { f, x: f?.x });
    let x = f ? f.x + clamp(speed, -120, 120) * ((base - f.y) / 430) * c.pick(0.3, 0.7, 1) + c.miss(c.pick(46, 25, 8)) : W / 2;
    // Il évite les tirs qu'il a vus venir.
    const bolts = o.bolts.filter(k => k.y < base + 12 && base - k.y < 100 && (k.seen ??= rnd() < c.pick(0.6, 0.78, 0.9)));
    x = clamp(x, 24, W - 24);
    const cost = q => Math.abs(q - x) + bolts.reduce((v, k) => v + (Math.abs(k.x - q) < 27 ? 300 - (base - k.y) : 0), 0);
    let to = o.x;
    for (let k = -4; k <= 4; k++) { const q = clamp(o.x + (k * step) / 4, 22, W - 22); if (cost(q) < cost(to)) to = q; }
    if (Math.abs(x - o.x) < step && cost(x) < cost(to)) to = x;
    const q = c.out({ x: to, y: 200 });
    c.hold(q.x, q.y);
  }],
  bulles: [0.1, c => {
    const { p, mem, rnd } = c, { s, gun, x: X, top } = c.state, o = s[p];
    if (o.fly || (mem.t = (mem.t ?? 1) - 0.1) > 0) return;
    let best = null;
    for (let a = 0.3; a < 2.85; a += c.pick(0.17, 0.12, 0.07)) {
      let x = gun.x, y = gun.y, dx = Math.cos(a);
      const dy = -Math.sin(a);
      while (!o.sheet.touches(x - X, y - top)) { x += dx * 8; y += dy * 8; if (x < X + BUBBLE || x > W - X - BUBBLE) dx = -dx; }
      const [k, r] = o.sheet.slot(x - X, y - top), n = o.sheet.wouldPop(k, r, o.now);
      const v = (n > 2 ? 6 + n : n) - r * 1.6;
      if (!best || v > best.v) best = { v, a };
    }
    const a = best.a + c.miss(c.pick(0.13, 0.06, 0.02)), q = c.out({ x: gun.x + Math.cos(a) * 120, y: gun.y - Math.sin(a) * 120 });
    c.hold(q.x, q.y); c.free();
    mem.t = c.pick(1.5, 0.8, 0.35) * (0.8 + rnd() * 0.4);
  }],
  flipper: [1 / 60, c => {
    const { p, m, mem } = c, { ball, bats, line, mid, len } = c.state, b = m.toSide(p, ball), vy = p ? -ball.vy : ball.vy;
    if (mem.until > 0) { if (!--mem.until) c.free(); return; }
    if (vy < 0 || b.y < line - 70 || b.y > line + 60) { mem.ahead = undefined; return; }
    // Hauteur de la bille au-dessus de la batte : il lève quand elle va la toucher, plus ou moins tôt.
    mem.ahead ??= c.rnd() < c.pick(0.4, 0.14, 0) ? -9 : 0.045 + c.miss(c.pick(0.2, 0.1, 0.02)); // -9 : il l'oublie
    const k = b.x < W / 2 ? 0 : 1, along = clamp(k ? W - 100 - b.x : b.x - 100, 0, len[p]);
    const gap = line + along * Math.tan(bats[p][k].a) - b.y - 20;
    if (along < 12 || gap > vy * mem.ahead) return;
    const q = c.out({ x: k ? 320 : 80, y: 250 }); c.hold(q.x, q.y); mem.until = 10; mem.ahead = undefined;
  }],
  chevaliers: [0.1, c => {
    const { p, rnd, mem } = c, { s, lava } = c.state, o = s[p], e = s[1 - p], dx = ((e.x - o.x + W * 1.5) % W) - W / 2, above = e.y - o.y;
    if ((mem.t = (mem.t ?? 0) - 0.1) > 0) return;
    if (above > 18 && Math.abs(dx) < 70 && o.y < lava - 60) return; // il se laisse tomber dessus
    const want = Math.max(40, Math.min(e.y + e.vy * 0.15 - 38, lava - 80)) + c.miss(c.pick(60, 30, 8));
    if (o.y + o.vy * 0.12 < want) return;
    c.tap({ x: (dx > 0) === (above > 6) ? 320 : 80, y: 200 }); // plus bas que l'autre : il s'éloigne
    mem.t = c.pick(0.3, 0.2, 0.1) * (0.7 + rnd() * 0.6);
  }],
  corde: [0.05, c => { if (c.rnd() < c.pick(0.17, 0.25, 0.34)) c.tap({ x: 200, y: 200 }); }],
  blocks: [0.05, c => {
    const { boards, pad } = c.state, { p, mem } = c, b = boards[p];
    if ((mem.t = (mem.t ?? 0.5) - 0.05) > 0 || b.over) return;
    mem.t = c.pick(0.42, 0.26, 0.15);
    const id = b.next;
    if (mem.id !== id) { mem.id = id; mem.rot = 0; mem.goal = placement(b, c); mem.stuck = 0; }
    const g = mem.goal, press = act => c.tap(pad(act));
    if (!g || mem.stuck > 3) return press('drop');
    const x = b.piece.x;
    if (mem.rot < g.rot) { press('rotate'); mem.rot++; return; }
    if (x !== g.x) { press(x < g.x ? 'right' : 'left'); if (b.piece.x === x) mem.stuck++; return; }
    press('drop');
  }],
  calcul: [0.1, c => {
    const { s, spot } = c.state, q = s[c.p], { mem, rnd } = c;
    if (mem.q !== q.q) { mem.q = q.q; mem.t = c.pick(4.2, 2.8, 1.7) * (0.7 + rnd() * 0.6); }
    if (q.wait > 0 || q.rest > 0 || (mem.t -= 0.1) > 0) return;
    const wrong = rnd() < c.pick(0.15, 0.08, 0.03), i = q.q.choices.findIndex(v => (v === q.q.answer) !== wrong);
    c.tap(spot(i));
  }],
  chifoumi: [0.2, c => {
    const { fight, picks, shown, clock, sign, power } = c.state, { p, mem, rnd } = c;
    mem.seen ??= [0, 0, 0];
    if (shown) { if (!mem.noted) { mem.seen[shown[1 - p]]++; mem.noted = true; } return; }
    mem.noted = false;
    if (picks[p] !== null || clock > (mem.at ??= 1 + rnd() * 2)) return;
    mem.at = undefined;
    for (const k of [0, 1, 2]) if (fight.owned[p][k] && rnd() < c.pick(0.25, 0.6, 0.9) && (k !== 1 || fight.hearts[p] < fight.max[p])) c.tap(power(k));
    // En difficile, il mise parfois contre le signe que tu joues le plus. Il ne regarde jamais ton choix en cours.
    const habit = mem.seen.indexOf(Math.max(...mem.seen));
    c.tap(sign(rnd() < c.pick(0, 0.2, 0.5) ? (habit + 1) % 3 : Math.floor(rnd() * 3)));
  }],
};

/** Meilleure pose d'une pièce au duel de blocs : { rot, x }. */
function placement(b, c) {
  const list = [];
  let cells = b.piece.cells;
  for (let rot = 0; rot < 4; rot++, cells = turned(cells)) for (let x = 0; x < BCOLS; x++) {
    if (!b.fits({ cells, x, y: 0 })) continue;
    let y = 0;
    while (b.fits({ cells, x, y: y + 1 })) y++;
    const grid = b.grid.map(r => [...r]);
    for (const [i, j] of cells) grid[y + j][x + i] = 1;
    const kept = grid.filter(r => r.some(v => !v)), lines = BROWS - kept.length;
    let holes = 0, total = 0, rough = 0, last = null;
    for (let i = 0; i < BCOLS; i++) {
      const at = kept.findIndex(r => r[i]), h = at < 0 ? 0 : kept.length - at;
      if (at >= 0) for (let j = at; j < kept.length; j++) if (!kept[j][i]) holes++;
      total += h; if (last !== null) rough += Math.abs(h - last);
      last = h;
    }
    list.push({ rot, x, v: lines * 8 - holes * 6 - total * 0.8 - rough * 1.1 });
  }
  list.sort((a, z) => z.v - a.v);
  return list[c.rnd() < c.pick(0.45, 0.15, 0) ? Math.floor(c.rnd() * Math.min(6, list.length)) : 0];
}

export const hasBot = id => id in BOTS;

/** Pilote du joueur p, à appeler à chaque pas du moteur. */
export function pilot(m, game, id, level, p = 1, rnd = Math.random) {
  const [every, act] = BOTS[id], held = { x: 0, y: 0, on: false }, half = m.h / 2;
  const out = q => (p ? { x: W - q.x, y: half - q.y } : { x: q.x, y: half + q.y }); // du joueur vers l'écran
  const finger = -10 - p, second = -20 - p; // jamais les numéros de vrais doigts
  const c = {
    p, m, rnd, out, level: LEVELS.indexOf(level), mem: {},
    pick(...v) { return v[this.level]; },
    miss: x => (rnd() * 2 - 1) * x,
    hold(x, y) { const pt = { id: finger, x, y, player: p }; if (held.on) game.move?.(p, pt); else game.down(p, pt); Object.assign(held, { x, y, on: true }); },
    free() { if (held.on) game.up?.(p, { id: finger, x: held.x, y: held.y, player: p }); held.on = false; },
    tap(q) { const pt = { id: second, ...out(q), player: p }; game.down(p, pt); game.up?.(p, pt); },
  };
  let wait = 0;
  return {
    reset() { c.free(); c.mem = {}; wait = 0; },
    step(dt) {
      if ((wait -= dt) > 0) return;
      wait += every;
      c.state = game.state;
      act(c);
    },
  };
}
