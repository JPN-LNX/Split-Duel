import { W, COLORS, disc, rounded } from '../engine.js';
import { COLS, Pantry } from './souris-logic.js';

const X = 40, CELL = (W - 2 * X) / COLS;

/** Souris vue de dessus, museau vers la droite. */
function mouse(g, ink, paper, wag) {
  g.strokeStyle = ink; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-17, 7 * wag, -23, -4 * wag); g.stroke();
  g.fillStyle = ink;
  g.beginPath(); g.moveTo(17, 0); g.quadraticCurveTo(6, -12, -5, -10); g.quadraticCurveTo(-14, 0, -5, 10); g.quadraticCurveTo(6, 12, 17, 0); g.fill();
  for (const k of [-1, 1]) { disc(g, 0, 9 * k, 6, ink); disc(g, 0, 9 * k, 3, COLORS.accent); disc(g, 9, 3.5 * k, 1.9, paper); }
  disc(g, 17, 0, 2.2, COLORS.hint);
}
/** Tête de chat, toujours droite pour qu'on la reconnaisse. */
function cat(g, body, line, scared) {
  g.fillStyle = body;
  g.beginPath(); g.moveTo(-14, 2); g.lineTo(-14, -17); g.lineTo(-4, -10); g.lineTo(4, -10); g.lineTo(14, -17); g.lineTo(14, 2); g.quadraticCurveTo(13, 14, 0, 14); g.quadraticCurveTo(-13, 14, -14, 2); g.fill();
  for (const k of [-1, 1]) disc(g, 6 * k, -1, scared ? 2.2 : 3.4, line);
  if (!scared) for (const k of [-1, 1]) rounded(g, 6 * k - 1, -4, 2, 6, 1, body);
  g.strokeStyle = line; g.lineWidth = 1.8; g.lineCap = 'round';
  g.beginPath();
  if (scared) { g.moveTo(-6, 8); g.lineTo(-3, 6); g.lineTo(0, 8); g.lineTo(3, 6); g.lineTo(6, 8); } else { g.moveTo(-4, 6); g.quadraticCurveTo(-2, 9, 0, 6); g.quadraticCurveTo(2, 9, 4, 6); }
  g.moveTo(-9, 5); g.lineTo(-18, 3); g.moveTo(9, 5); g.lineTo(18, 3);
  g.stroke();
}
const wedge = (g, x, y) => {
  g.fillStyle = COLORS.accent;
  g.beginPath(); g.moveTo(x - 11, y + 7); g.lineTo(x + 11, y + 7); g.lineTo(x + 11, y - 1); g.lineTo(x - 3, y - 9); g.closePath(); g.fill();
  disc(g, x + 5, y + 2, 2.2, COLORS.board); disc(g, x - 3, y + 2.5, 1.7, COLORS.board);
};

export default {
  id: 'souris', name: 'Souris gourmandes', target: 2, holdOnStart: true,
  rules: 'Glisse le doigt pour tourner. Mange plus que l’autre et fuis les chats. Un fromage leur fait peur ! 2 manches gagnantes.',
  childHelp: 'Enfant : les chats te chassent moins, et tu ne perds rien s’ils t’attrapent.',
  icon: (f, b, a) => `<path d="M-60 50V-22H-22M60 50V-50H-22" fill="none" stroke="${f}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M-40 34Q-58 28-50 12" fill="none" stroke="${f}" stroke-width="5" stroke-linecap="round"/><path d="M34 36Q12 4-14 4Q-42 6-42 36Q-42 44-34 44H26Q36 44 34 36z" fill="${f}"/><circle cx="-6" cy="4" r="14" fill="${f}"/><circle cx="-6" cy="4" r="7" fill="${a}"/><circle cx="14" cy="26" r="4" fill="${b}"/><path d="M12-8L46-8V-24L22-36z" fill="${a}"/><circle cx="35" cy="-17" r="4" fill="${b}"/>`,
  create(m) {
    const rows = Math.floor((m.h - 24) / CELL), y0 = (m.h - rows * CELL) / 2;
    const xy = (c, r) => [X + (c + 0.5) * CELL, y0 + (r + 0.5) * CELL];
    let s, touch, pops, done;
    return {
      get state() { return s; }, // lu par le téléphone (bots.js) et les tests
      start() {
        s = new Pantry(rows, [m.isChild(0), m.isChild(1)], Math.random);
        touch = [null, null]; pops = []; done = false;
      },
      down(p, pt) { touch[p] = { ...pt }; },
      move(p, pt) {
        const k = touch[p];
        if (k?.id !== pt.id) return;
        const dx = pt.x - k.x, dy = pt.y - k.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
        s.steer(p, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
        touch[p] = { ...pt };
      },
      up(p, pt) { if (touch[p]?.id === pt.id) touch[p] = null; },
      update(dt) {
        if (done) return;
        for (const k of pops) k.t -= dt;
        pops = pops.filter(k => k.t > 0);
        for (const e of s.tick(dt)) {
          if (e.type === 'eat') { m.sfx('crumb'); continue; }
          if (e.type === 'cheese') { m.sfx('clear'); m.buzz(20); continue; }
          const [x, y] = xy(e.x, e.y), caught = e.type === 'caught';
          m.sfx(caught ? 'hurt' : 'bump'); m.buzz(caught ? 70 : 30);
          m.burst(x, y, COLORS.fg[e.p], 14);
          if (!caught || !m.isChild(e.p)) pops.push({ x, y, p: e.p, s: caught ? '−3' : '+5', t: 1 });
        }
        const w = s.winner();
        if (w !== undefined) { done = true; m.win(w, 'Bien mangé !'); }
      },
      draw(g) {
        const right = X + COLS * CELL, bottom = y0 + rows * CELL;
        rounded(g, X - 7, y0 - 7, COLS * CELL + 14, rows * CELL + 14, 16, COLORS.wall);
        rounded(g, X, y0, COLS * CELL, rows * CELL, 9, COLORS.board);
        g.strokeStyle = COLORS.wall; g.lineWidth = 6; g.lineCap = 'round';
        g.beginPath();
        s.maze.open.forEach((o, i) => {
          const x = X + (i % COLS) * CELL, y = y0 + Math.floor(i / COLS) * CELL;
          if (!o[1] && x + CELL < right - 1) { g.moveTo(x + CELL, y); g.lineTo(x + CELL, y + CELL); }
          if (!o[2] && y + CELL < bottom - 1) { g.moveTo(x, y + CELL); g.lineTo(x + CELL, y + CELL); }
        });
        g.stroke();
        s.food.forEach((f, i) => {
          const [x, y] = xy(i % COLS, Math.floor(i / COLS));
          if (f === 1) disc(g, x, y, 3.4, COLORS.accent);
          if (f === 2) wedge(g, x, y);
        });
        const power = Math.max(...s.mice.map(o => o.power));
        for (const p of [0, 1]) {
          const o = s.mice[p], [x, y] = xy(...s.at(o));
          if (o.safe > 0 && Math.floor(o.safe * 8) % 2) continue;
          if (o.power > 0 && (o.power > 1.5 || Math.floor(o.power * 8) % 2)) { g.globalAlpha = 0.55; disc(g, x, y, 20, COLORS.hint); g.globalAlpha = 1; }
          g.save();
          g.translate(x, y); g.rotate(((o.dir + 3) % 4) * (Math.PI / 2));
          mouse(g, COLORS.fg[p], COLORS.bg[p], o.moving ? Math.sin(s.time * 14) : 0.6);
          g.restore();
        }
        for (const c of s.cats) {
          const [x, y] = xy(...s.at(c)), scared = power > 0 && (power > 1.5 || Math.floor(power * 8) % 2 === 1);
          g.globalAlpha = c.wait > 0 ? 0.45 : 1;
          g.save();
          g.translate(x, y);
          cat(g, ...(scared ? [COLORS.hint, COLORS.cat[0]] : COLORS.cat), scared);
          g.restore();
          g.globalAlpha = 1;
        }
        for (const k of pops) m.side(k.p, () => { const q = m.toSide(k.p, k); m.text(k.s, q.x, q.y - 26 - (1 - k.t) * 20, 26, COLORS.fg[k.p]); });
        // Miettes mangées, dans la marge de chacun.
        for (const p of [0, 1]) m.side(p, () => {
          m.text(String(s.mice[p].n), 19, m.h / 2 - 22, 21, COLORS.fg[p]);
        });
      },
    };
  },
};
