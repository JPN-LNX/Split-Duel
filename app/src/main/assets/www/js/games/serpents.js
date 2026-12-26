import { W, COLORS, disc, rounded } from '../engine.js';
import { Arena, DIRS } from './serpents-logic.js';

const CELL = 18, COLS = 18, X = (W - COLS * CELL) / 2;

export default {
  id: 'serpents', name: 'Serpents', target: 3, holdOnStart: true,
  rules: 'Glisse le doigt pour tourner. Ne touche ni les murs ni les serpents, et bloque l’autre. 3 manches gagnantes.',
  childHelp: 'Enfant : ton serpent peut passer à travers son propre corps.',
  icon: (f, b, a) => `<g fill="none" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path d="M-48 46V6H-14V-42" stroke="${f}"/><path d="M48-46V-6H16V28H-12" stroke="${a}"/></g><circle cx="-14" cy="-42" r="11" fill="${f}"/><circle cx="-14" cy="-45" r="4" fill="${b}"/><circle cx="-14" cy="28" r="11" fill="${a}"/><circle cx="-17" cy="28" r="4" fill="${b}"/>`,
  create(m) {
    const rows = Math.floor((m.h - 20) / CELL), y0 = (m.h - rows * CELL) / 2;
    let arena, clock, time, touch, over;
    return {
      get arena() { return arena; }, // lu par les tests
      get state() { return arena; }, // lu par le téléphone (bots.js) et les tests
      start() {
        arena = new Arena(COLS, rows, [m.isChild(0), m.isChild(1)]);
        clock = time = 0; touch = [null, null]; over = false;
      },
      down(p, pt) { touch[p] = { ...pt }; },
      move(p, pt) {
        const k = touch[p];
        if (k?.id !== pt.id) return;
        const dx = pt.x - k.x, dy = pt.y - k.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 15) return;
        arena.steer(p, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS.right : DIRS.left) : dy > 0 ? DIRS.down : DIRS.up);
        touch[p] = { ...pt };
      },
      up(p, pt) { if (touch[p]?.id === pt.id) touch[p] = null; },
      update(dt) {
        if (over) return;
        time += dt; clock += dt;
        const every = Math.max(0.085, 0.15 - time * 0.0018);
        if (clock < every) return;
        clock -= every;
        const dead = arena.tick();
        if (!dead.length) return;
        over = true;
        for (const p of dead) {
          const [x, y] = arena.snakes[p].path.at(-1);
          m.burst(X + (x + 0.5) * CELL, y0 + (y + 0.5) * CELL, COLORS.fg[p], 20);
        }
        m.sfx('hurt'); m.buzz(70);
        m.win(dead.length > 1 ? null : 1 - dead[0], 'Gagné !');
      },
      draw(g) {
        rounded(g, X - 6, y0 - 6, COLS * CELL + 12, rows * CELL + 12, 10, COLORS.board2);
        g.fillStyle = COLORS.board; g.fillRect(X, y0, COLS * CELL, rows * CELL);
        const at = ([x, y]) => [X + (x + 0.5) * CELL, y0 + (y + 0.5) * CELL];
        g.lineCap = g.lineJoin = 'round';
        for (const p of [0, 1]) {
          const s = arena.snakes[p], head = at(s.path.at(-1));
          g.strokeStyle = COLORS.fg[p]; g.lineWidth = CELL * 0.72;
          g.beginPath(); g.moveTo(...at(s.path[0]));
          for (const c of s.path) g.lineTo(...at(c));
          g.stroke();
          disc(g, ...head, CELL * 0.52, COLORS.fg[p]);
          const [dx, dy] = s.dir;
          for (const k of [-1, 1]) disc(g, head[0] + dx * 3 - dy * 4 * k, head[1] + dy * 3 + dx * 4 * k, 2.2, COLORS.bg[p]);
        }
      },
    };
  },
};
