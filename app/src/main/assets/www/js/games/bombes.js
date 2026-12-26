import { W, COLORS, disc, rounded } from '../engine.js';
import { stick, drag } from './stick.js';

const COLS = 9, CELL = 36, X = (W - COLS * CELL) / 2, SPEED = 4.3, FUSE = 2.1, BLAST = 0.45, RAIN = 45;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const FREE = 0, PILLAR = 1, CRATE = 2;

export default {
  id: 'bombes', name: 'Bombes', target: 3, holdOnStart: true,
  rules: 'Glisse le doigt pour marcher, tape pour poser une bombe. Casse les caisses et piège l’autre. 3 manches gagnantes.',
  childHelp: 'Enfant : tes bombes ne te blessent pas, et tu résistes à une explosion.',
  icon: (f, b, a) => `<circle cx="-6" cy="14" r="36" fill="${f}"/><rect x="6" y="-32" width="18" height="16" rx="4" fill="${f}" transform="rotate(35 15 -24)"/><path d="M22-26Q32-46 44-36" fill="none" stroke="${f}" stroke-width="6" stroke-linecap="round"/><path d="M48-56l3 11 11-3-7 9 9 7-11 1-1 11-7-9-10 5 4-11-9-6 11-3z" fill="${a}"/><path d="M-26 6A22 22 0 0 1-12-6" fill="none" stroke="${b}" stroke-width="6" stroke-linecap="round"/>`,
  create(m) {
    let rows = Math.floor((m.h - 16) / CELL);
    if (rows % 2 === 0) rows--;
    const y0 = (m.h - rows * CELL) / 2, n = COLS * rows;
    const at = (c, r) => [X + (c + 0.5) * CELL, y0 + (r + 0.5) * CELL];
    const step = (i, d, k = 1) => {
      const c = (i % COLS) + DIRS[d][0] * k, r = Math.floor(i / COLS) + DIRS[d][1] * k;
      return c >= 0 && c < COLS && r >= 0 && r < rows ? r * COLS + c : -1;
    };
    let grid, gifts, men, bombs, fire, sticks, time, rain, over;
    const where = o => [(o.cell % COLS) + DIRS[o.dir][0] * o.t, Math.floor(o.cell / COLS) + DIRS[o.dir][1] * o.t];
    const near = o => (o.t > 0.5 ? step(o.cell, o.dir) : o.cell);
    const open = i => i >= 0 && grid[i] === FREE && !bombs.some(b => b.i === i);

    function put(p) {
      const o = men[p], i = near(o);
      if (over || bombs.filter(b => b.p === p).length >= o.max || bombs.some(b => b.i === i)) return;
      bombs.push({ p, i, t: FUSE, range: o.range });
      m.sfx('drop'); m.buzz(15);
    }
    /** Cases touchées par une bombe : elle s'arrête aux piliers et à la première caisse. */
    function reach(b) {
      const out = [b.i];
      for (let d = 0; d < 4; d++) for (let k = 1; k <= b.range; k++) {
        const i = step(b.i, d, k);
        if (i < 0 || grid[i] === PILLAR) break;
        out.push(i);
        if (grid[i] === CRATE) break;
      }
      return out;
    }
    function explode(b) {
      if (b.done) return;
      b.done = true;
      m.sfx('bump'); m.buzz(40);
      const cells = reach(b);
      const crates = cells.filter(i => grid[i] === CRATE);
      for (const i of cells) {
        fire.push({ i, p: b.p, t: BLAST });
        if (grid[i] === FREE) gifts.delete(i);
      }
      for (const i of crates) {
        grid[i] = FREE;
        const q = Math.random();
        if (q < 0.32) gifts.set(i, q < 0.17 ? 'range' : 'bomb');
      }
      for (const o of bombs) if (!o.done && cells.includes(o.i)) explode(o); // en chaîne
    }
    function walk(p, dt) {
      const o = men[p], k = sticks[p];
      let want = -1;
      if (k) {
        const dx = k.x - k.x0, dy = k.y - k.y0;
        if (Math.hypot(dx, dy) > 12) want = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
      }
      let v = SPEED * dt;
      if (o.t > 0 && want === (o.dir + 2) % 4) { o.cell = step(o.cell, o.dir); o.dir = want; o.t = 1 - o.t; }
      while (v > 0) {
        if (o.t === 0) {
          if (want < 0 || !open(step(o.cell, want))) { if (want >= 0) o.dir = want; break; }
          o.dir = want;
        }
        const left = 1 - o.t;
        if (v < left) { o.t += v; break; } // finit toujours sa case, même doigt levé
        v -= left; o.cell = step(o.cell, o.dir); o.t = 0;
      }
      const kind = gifts.get(near(o));
      if (kind) {
        gifts.delete(near(o));
        if (kind === 'range') o.range++; else o.max++;
        m.sfx('clear'); m.buzz(20);
      }
    }
    return {
      get state() { return { grid, men, bombs, fire, gifts, reach, step, near, cols: COLS, rows }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        const a = (rows - 1) * COLS, corner = [a, n - 1 - a];
        const calm = new Set(corner.flatMap(c => [c, ...DIRS.map((_, d) => step(c, d)), ...DIRS.map((_, d) => step(c, d, 2))]));
        grid = Array(n).fill(FREE);
        for (let i = 0; i < n; i++) if ((i % COLS) % 2 && Math.floor(i / COLS) % 2) grid[i] = PILLAR;
        for (let i = 0; i < n / 2; i++) if (grid[i] === FREE && !calm.has(i) && Math.random() < 0.6) grid[i] = grid[n - 1 - i] = CRATE;
        gifts = new Map(); bombs = []; fire = []; sticks = [null, null]; time = 0; rain = RAIN; over = false;
        men = corner.map((cell, p) => ({ cell, dir: p ? 2 : 0, t: 0, range: 2, max: 1, lives: m.isChild(p) ? 2 : 1, safe: 0 }));
      },
      down(p, pt) { if (sticks[p]) put(p); else sticks[p] = stick(pt, time); },
      move(p, pt) { if (sticks[p]?.id === pt.id) drag(sticks[p], pt, 34); },
      up(p, pt) {
        const k = sticks[p];
        if (k?.id !== pt.id) return;
        sticks[p] = null;
        if (m.phase === 'play' && !m.paused && k.far < 12 && time - k.t < 0.3) put(p);
      },
      update(dt) {
        time += dt;
        if (over) return;
        // Partie trop longue : des bombes tombent n'importe où, de plus en plus vite.
        if (time > rain) {
          rain = time + Math.max(0.35, 1.6 - (time - RAIN) * 0.04);
          const free = grid.flatMap((q, i) => (q === FREE && open(i) ? [i] : []));
          bombs.push({ p: -1, i: free[Math.floor(Math.random() * free.length)], t: FUSE, range: 2 });
        }
        for (const p of [0, 1]) { men[p].safe -= dt; walk(p, dt); }
        for (const b of bombs) b.t -= dt;
        for (const b of bombs) if (b.t <= 0) explode(b);
        bombs = bombs.filter(b => !b.done);
        for (const f of fire) f.t -= dt;
        fire = fire.filter(f => f.t > 0);
        men.forEach((o, p) => {
          const i = near(o);
          if (o.safe > 0 || !fire.some(f => f.i === i && !(m.isChild(p) && f.p === p))) return;
          o.lives--; o.safe = 1.6;
          const [x, y] = at(...where(o));
          m.burst(x, y, COLORS.fg[p], 20); m.sfx('hurt'); m.buzz(80);
        });
        const dead = [0, 1].filter(p => men[p].lives <= 0);
        if (dead.length) { over = true; m.win(dead.length > 1 ? null : 1 - dead[0], 'Boum !'); }
      },
      draw(g) {
        rounded(g, X - 6, y0 - 6, COLS * CELL + 12, rows * CELL + 12, 12, COLORS.board2);
        rounded(g, X, y0, COLS * CELL, rows * CELL, 6, COLORS.board);
        grid.forEach((q, i) => {
          if (q === FREE) return;
          const x = X + (i % COLS) * CELL, y = y0 + Math.floor(i / COLS) * CELL;
          if (q === PILLAR) { rounded(g, x + 2, y + 2, CELL - 4, CELL - 4, 8, COLORS.wall); return; }
          rounded(g, x + 3, y + 3, CELL - 6, CELL - 6, 5, COLORS.hint);
          g.strokeStyle = COLORS.board; g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(x + 9, y + 9); g.lineTo(x + CELL - 9, y + CELL - 9); g.moveTo(x + CELL - 9, y + 9); g.lineTo(x + 9, y + CELL - 9); g.stroke();
        });
        for (const [i, kind] of gifts) {
          const [x, y] = at(i % COLS, Math.floor(i / COLS));
          rounded(g, x - 12, y - 12, 24, 24, 8, COLORS.accent);
          if (kind === 'bomb') disc(g, x, y, 6, COLORS.bg[0]);
          else { rounded(g, x - 8, y - 2, 16, 4, 2, COLORS.bg[0]); rounded(g, x - 2, y - 8, 4, 16, 2, COLORS.bg[0]); }
        }
        for (const b of bombs) {
          const [x, y] = at(b.i % COLS, Math.floor(b.i / COLS)), k = 1 + 0.09 * Math.sin(b.t * (b.t < 0.7 ? 34 : 12));
          disc(g, x, y + 1, 12.5 * k, b.p < 0 ? COLORS.accent : COLORS.fg[b.p]);
          disc(g, x - 4, y - 3, 3, COLORS.bg[0]);
          disc(g, x + 9 * k, y - 11 * k, 3.4, COLORS.accent);
        }
        for (const f of fire) {
          const [x, y] = at(f.i % COLS, Math.floor(f.i / COLS)), k = Math.min(1, f.t / 0.15) * (CELL / 2);
          rounded(g, x - k, y - k, 2 * k, 2 * k, 9, COLORS.accent);
          disc(g, x, y, k * 0.45, COLORS.bg[0]);
        }
        men.forEach((o, p) => {
          const [x, y] = at(...where(o));
          if (o.lives > 0 && (o.safe <= 0 || Math.floor(o.safe * 8) % 2)) {
            g.save();
            g.translate(x, y);
            if (p) g.rotate(Math.PI); // chacun voit son bonhomme à l'endroit
            const s = p ? -1 : 1, [dx, dy] = DIRS[o.dir], hop = Math.sin(o.t * Math.PI) * 3;
            disc(g, -6, 12, 4.5, COLORS.fg[p]); disc(g, 6, 12, 4.5, COLORS.fg[p]);
            rounded(g, -12, -13 - hop, 24, 26, 11, COLORS.fg[p]);
            rounded(g, -9 + s * dx * 2, -8 - hop + s * dy * 1.5, 18, 10, 5, COLORS.bg[p]);
            for (const k of [-1, 1]) disc(g, k * 4 + s * dx * 3, -3 - hop + s * dy * 2, 2, COLORS.fg[p]);
            if (m.isChild(p) && o.lives > 1) { g.strokeStyle = COLORS.fg[p]; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.stroke(); }
            g.restore();
          }
          const k = sticks[p];
          if (k && k.far > 12) {
            g.globalAlpha = 0.3;
            disc(g, k.x0, k.y0, 34, COLORS.grey); disc(g, k.x, k.y, 16, COLORS.fg[p]);
            g.globalAlpha = 1;
          }
        });
      },
    };
  },
};
