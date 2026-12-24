import { W, COLORS, rounded, disc } from '../engine.js';
import { mix, light } from '../theme.js';
import { Board, COLS, ROWS, GARBAGE } from './blocks-logic.js';

// Teintes d'une pièce selon le joueur : claires sur la grille foncée, foncées sur la claire.
const TINT = light ? [0, 1].map(p => [COLORS.fg[p], COLORS.accent, mix(COLORS.fg[p], '#ffffff', 0.5)]) : [1, 0].map((q, p) => [COLORS.fg[q], COLORS.accent, mix(COLORS.fg[p], COLORS.fg[q], 0.6)]);
const KIND = [1, 0, 2, 0, 1, 2, 0, 1];
const tint = (p, c) => (c === GARBAGE ? mix(COLORS.fg[p], light ? '#ffffff' : COLORS.fg[1 - p], light ? 0.72 : 0.23) : TINT[p][KIND[c]]);
const REPEAT = 0.2, RATE = 0.065;

const square = (x, y, c) => `<rect x="${x + 1}" y="${y + 1}" width="18" height="18" rx="2.5" fill="${c}"/>`;

export default {
  id: 'blocks', name: 'Duel de blocs', target: 2,
  rules: 'Remplis des lignes. Deux lignes d’un coup, ou deux coups de suite, en envoient à l’autre. 2 manches gagnantes.',
  childHelp: 'Enfant : les blocs tombent moins vite et tu reçois deux fois moins de lignes.',
  icon: (f, b, a) => [[-60, 36], [-40, 36], [-20, 36], [-60, 16], [-40, -34], [-20, -34], [-20, -14]].map(([x, y]) => square(x, y, f)).join('')
    + [[0, 36], [20, 36], [40, 36], [20, 16], [40, 16], [20, -54], [20, -34], [40, -34]].map(([x, y]) => square(x, y, a)).join(''),
  create(m) {
    const lane = m.h / 2, top = 40;
    const cell = Math.floor((lane - top - 14) / ROWS);
    const bw = cell * COLS, bh = cell * ROWS, bx = (W - bw) / 2;
    const sw = bx - 20, bhBtn = Math.min(92, (bh - 90) / 2);
    const row = i => top + bh - (2 - i) * bhBtn - (1 - i) * 10;
    const PADS = [
      { act: 'rotate', x: 10, y: row(0) }, { act: 'left', x: 10, y: row(1) },
      { act: 'drop', x: W - 10 - sw, y: row(0) }, { act: 'right', x: W - 10 - sw, y: row(1) },
    ];
    let boards, held, clock, time, share;

    const delay = p => (m.isChild(p) ? Math.max(0.45, 1.05 - time * 0.004) : Math.max(0.14, 0.72 - time * 0.0055));

    function settle(p, res) {
      clock[p] = 0;
      m.sfx(res.cleared ? 'clear' : 'drop');
      if (res.cleared) m.buzz(30);
      const q = 1 - p;
      share[q] += res.attack * (m.isChild(q) ? 0.5 : 1);
      const n = Math.floor(share[q]);
      share[q] -= n; boards[q].pending += n;
    }
    function act(p, a) {
      const b = boards[p];
      if (b.over) return;
      if (a === 'left') b.move(-1);
      if (a === 'right') b.move(1);
      if (a === 'rotate' && b.rotate()) m.sfx('flip');
      if (a === 'drop') settle(p, b.drop());
    }

    function arrow(g, a, x, y, color) {
      g.save();
      g.translate(x, y);
      g.fillStyle = g.strokeStyle = color; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      if (a === 'rotate') {
        g.arc(0, 0, 14, -0.4, 4.3); g.stroke();
        g.beginPath(); g.moveTo(6, -14); g.lineTo(21, -14); g.lineTo(14, 1); g.fill();
      } else if (a === 'drop') {
        g.moveTo(0, -16); g.lineTo(0, 6); g.moveTo(-11, -4); g.lineTo(0, 7); g.lineTo(11, -4); g.moveTo(-13, 17); g.lineTo(13, 17); g.stroke();
      } else {
        const s = a === 'left' ? -1 : 1;
        g.moveTo(-7 * s, -15); g.lineTo(9 * s, 0); g.lineTo(-7 * s, 15); g.stroke();
      }
      g.restore();
    }
    const block = (g, p, x, y, s, c) => rounded(g, x + 1, y + 1, s - 2, s - 2, s * 0.14, tint(p, c));

    return {
      start() {
        const seed = (Math.random() * 2 ** 31) | 0;
        boards = [new Board(seed), new Board(seed)];
        held = [new Map(), new Map()]; clock = [0, 0]; share = [0, 0]; time = 0;
      },
      down(p, pt) {
        const q = m.toSide(p, pt);
        const b = PADS.find(o => q.x >= o.x - 10 && q.x <= o.x + sw + 5 && q.y >= o.y - 5 && q.y <= o.y + bhBtn + 14);
        if (!b) return;
        held[p].set(pt.id, { a: b.act, t: -REPEAT });
        act(p, b.act);
      },
      up(p, pt) { held[p].delete(pt.id); },
      update(dt) {
        time += dt;
        for (const p of [0, 1]) {
          for (const k of held[p].values()) {
            if (k.a !== 'left' && k.a !== 'right') continue;
            for (k.t += dt; k.t >= RATE; k.t -= RATE) act(p, k.a);
          }
          clock[p] += dt;
          if (!boards[p].over && clock[p] >= delay(p)) {
            clock[p] = 0;
            const res = boards[p].fall();
            if (res) settle(p, res);
          }
        }
        const lost = [0, 1].filter(p => boards[p].over);
        if (lost.length) m.win(lost.length === 2 ? null : 1 - lost[0], 'Gagné !');
      },
      draw(g) {
        for (const p of [0, 1]) m.side(p, () => {
          const b = boards[p];
          rounded(g, bx - 6, top - 6, bw + 12, bh + 12, 12, light ? COLORS.board : COLORS.fg[p]);
          // Couloir sous la pièce, pour voir où elle va tomber.
          const xs = b.piece.cells.map(c => c[0]), x1 = b.piece.x + Math.min(...xs), x2 = b.piece.x + Math.max(...xs) + 1;
          if (!b.over) { g.fillStyle = light ? COLORS.board2 : COLORS.fg[1 - p] + '26'; g.fillRect(bx + x1 * cell, top, (x2 - x1) * cell, bh); }
          b.grid.forEach((r, y) => r.forEach((c, x) => {
            if (c) block(g, p, bx + x * cell, top + y * cell, cell, c - 1);
            else disc(g, bx + (x + 0.5) * cell, top + (y + 0.5) * cell, 1.6, COLORS.grey);
          }));
          if (!b.over) for (const [x, y] of b.piece.cells) block(g, p, bx + (b.piece.x + x) * cell, top + (b.piece.y + y) * cell, cell, b.piece.kind);
          // Lignes adverses en attente
          for (let i = 0; i < Math.min(b.pending, ROWS); i++) rounded(g, bx - 5, top + bh - (i + 1) * cell + 2, 5, cell - 4, 2, COLORS.accent);
          // Pièce suivante
          const n = b.next.cells, s = 15, nw = Math.max(...n.map(c => c[0])) + 1, nh = Math.max(...n.map(c => c[1])) + 1;
          const nx = W - 10 - sw / 2, ny = top + 28;
          rounded(g, nx - 30, ny - 24, 60, 48, 12, light ? COLORS.board : COLORS.fg[p]);
          for (const [x, y] of n) block(g, p, nx + (x - nw / 2) * s, ny + (y - nh / 2) * s, s, b.next.kind);
          const on = new Set([...held[p].values()].map(k => k.a));
          for (const o of PADS) {
            rounded(g, o.x, o.y, sw, bhBtn, 18, on.has(o.act) ? COLORS.accent : COLORS.fg[p]);
            arrow(g, o.act, o.x + sw / 2, o.y + bhBtn / 2, COLORS.bg[p]);
          }
        });
      },
    };
  },
};
