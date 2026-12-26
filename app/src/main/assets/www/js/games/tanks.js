import { W, COLORS, disc, rounded } from '../engine.js';
import { stick, drag } from './stick.js';
import { COLS, makeMaze, touches, walls } from './tanks-logic.js';

const X = 40, AW = W - 2 * X, WALL = 8, R = 15, SPEED = 98, SHOT = 215, BR = 5, MAX = 3;

export default {
  id: 'tanks', name: 'Bataille de tanks', target: 3, holdOnStart: true,
  rules: 'Glisse le doigt pour rouler, tape pour tirer. Les tirs rebondissent, même sur toi ! 3 manches gagnantes.',
  childHelp: 'Enfant : ton tank résiste au premier tir reçu, et tes tirs ne te blessent pas.',
  icon: (f, b, a) => `<rect x="-52" y="14" width="80" height="28" rx="14" fill="${f}"/><circle cx="-37" cy="28" r="6" fill="${b}"/><circle cx="-12" cy="28" r="6" fill="${b}"/><circle cx="13" cy="28" r="6" fill="${b}"/><path d="M-46 9L-38-6H16L23 9z" fill="${f}"/><path d="M-28-11a16 16 0 0 1 32 0z" fill="${f}"/><rect x="-6" y="-24" width="40" height="9" rx="3" fill="${f}" transform="rotate(-12 -6 -20)"/><circle cx="50" cy="-34" r="8" fill="${a}"/>`,
  create(m) {
    const top = 12, ah = m.h - 24, rows = Math.round(ah / 84);
    let grid, maze, tanks, shots, sticks, time;
    const blocked = (x, y, r) => maze.some(k => touches(k, x, y, r));

    function fire(p) {
      const t = tanks[p];
      if (t.cool > 0 || shots.filter(s => s.p === p).length >= MAX) return;
      t.cool = 0.3;
      shots.push({ p, x: t.x, y: t.y, vx: Math.cos(t.a) * SHOT, vy: Math.sin(t.a) * SHOT, bounce: 0, t: 0, out: false });
      m.sfx('dash');
    }
    /** Avance sur un axe ; renvoie false si un mur arrête le mouvement. */
    function slide(o, axis, d, r) {
      o[axis] += d;
      if (!blocked(o.x, o.y, r)) return true;
      o[axis] -= d;
      return false;
    }

    return {
      get tanks() { return tanks; }, // lu par les tests
      get state() { return { tanks, shots, grid, rows, blocked, cell: i => ({ x: X + ((i % COLS) + 0.5) * AW / COLS, y: top + (Math.floor(i / COLS) + 0.5) * ah / rows }), near: o => Math.min(rows - 1, Math.max(0, Math.floor((o.y - top) / ah * rows))) * COLS + Math.min(COLS - 1, Math.max(0, Math.floor((o.x - X) / AW * COLS))) }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        grid = makeMaze(rows, Math.random);
        maze = walls(grid, X, top, AW, ah, WALL);
        const cw = AW / COLS, ch = ah / rows, c = Math.random() < 0.5 ? 0.5 : COLS - 0.5;
        tanks = [0, 1].map(p => ({
          x: X + (p ? COLS - c : c) * cw, y: top + (p ? 0.5 : rows - 0.5) * ch,
          a: p ? Math.PI / 2 : -Math.PI / 2, cool: 0, lives: m.isChild(p) ? 2 : 1, safe: 0,
        }));
        shots = []; sticks = [null, null]; time = 0;
      },
      down(p, pt) {
        // Un deuxième doigt tire pendant que le premier conduit.
        if (sticks[p]) return fire(p);
        sticks[p] = stick(pt, time);
      },
      move(p, pt) {
        const k = sticks[p];
        if (k?.id !== pt.id) return;
        drag(k, pt, 40);
      },
      up(p, pt) {
        const k = sticks[p];
        if (k?.id !== pt.id) return;
        sticks[p] = null;
        if (m.phase === 'play' && !m.paused && k.far < 14 && time - k.t < 0.3) fire(p);
      },
      update(dt) {
        time += dt;
        for (const p of [0, 1]) {
          const t = tanks[p], k = sticks[p];
          t.cool -= dt; t.safe -= dt;
          if (!k) continue;
          const dx = k.x - k.x0, dy = k.y - k.y0, d = Math.hypot(dx, dy);
          if (d < 9) continue;
          const want = Math.atan2(dy, dx);
          const diff = Math.atan2(Math.sin(want - t.a), Math.cos(want - t.a));
          t.a += Math.max(-9 * dt, Math.min(9 * dt, diff));
          const v = SPEED * Math.min(1, d / 40) * dt, foe = tanks[1 - p];
          const ox = t.x, oy = t.y;
          slide(t, 'x', (dx / d) * v, R); slide(t, 'y', (dy / d) * v, R);
          const near = Math.hypot(t.x - foe.x, t.y - foe.y);
          if (near < 2 * R && near < Math.hypot(ox - foe.x, oy - foe.y)) { t.x = ox; t.y = oy; }
        }
        const dead = new Set();
        for (const s of shots) {
          s.t += dt;
          if (!slide(s, 'x', s.vx * dt, BR)) { s.vx = -s.vx; s.bounce++; m.sfx('wall'); }
          if (!slide(s, 'y', s.vy * dt, BR)) { s.vy = -s.vy; s.bounce++; m.sfx('wall'); }
          const own = tanks[s.p];
          if (Math.hypot(s.x - own.x, s.y - own.y) > R + BR + 3) s.out = true;
          for (const p of [0, 1]) {
            const t = tanks[p];
            if (p === s.p && (!s.out || m.isChild(p))) continue;
            if (s.done || Math.hypot(s.x - t.x, s.y - t.y) > R + BR) continue;
            s.done = true;
            if (t.safe > 0) continue;
            t.lives--; t.safe = 1;
            m.burst(t.x, t.y, COLORS.fg[p], 18); m.sfx('hurt'); m.buzz(70);
            if (t.lives <= 0) dead.add(p);
          }
        }
        shots = shots.filter(s => !s.done && s.bounce <= 4 && s.t < 6);
        if (dead.size) m.win(dead.size > 1 ? null : 1 - [...dead][0], 'Touché !');
      },
      draw(g) {
        rounded(g, X - WALL, top - WALL, AW + 2 * WALL, ah + 2 * WALL, 6, COLORS.board);
        g.fillStyle = COLORS.wall;
        for (const k of maze) g.fillRect(k.x, k.y, k.w, k.h);
        for (const s of shots) disc(g, s.x, s.y, BR + 1, COLORS.fg[s.p]);
        for (const p of [0, 1]) {
          const t = tanks[p], ink = COLORS.fg[p];
          if (t.lives > 0 && (t.safe <= 0 || Math.floor(t.safe * 10) % 2)) {
            g.save();
            g.translate(t.x, t.y); g.rotate(t.a);
            rounded(g, -16, -16, 32, 9, 3, ink); rounded(g, -16, 7, 32, 9, 3, ink);
            rounded(g, -13, -10, 26, 20, 3, ink);
            disc(g, 0, 0, 8.5, COLORS.accent); disc(g, 0, 0, 6, ink);
            rounded(g, 3, -3, 21, 6, 2, ink);
            g.restore();
            if (m.isChild(p) && t.lives > 1) { g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.arc(t.x, t.y, 25, 0, 7); g.stroke(); }
          }
          const k = sticks[p];
          if (k && k.far > 9) {
            g.globalAlpha = 0.4;
            disc(g, k.x0, k.y0, 40, COLORS.grey);
            const dx = k.x - k.x0, dy = k.y - k.y0, f = Math.min(1, 40 / (Math.hypot(dx, dy) || 1));
            disc(g, k.x0 + dx * f, k.y0 + dy * f, 17, ink);
            g.globalAlpha = 1;
          }
        }
      },
    };
  },
};
