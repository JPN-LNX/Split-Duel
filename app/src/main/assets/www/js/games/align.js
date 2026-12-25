import { W, COLORS, disc, rounded } from '../engine.js';
import { SLIPS } from './search.js';
import { COLS, ROWS, emptyBoard, canPlay, isFull, lineFrom, bestMove } from './align-logic.js';

const CELL = 44, R = 18, HINTS = 3, UNDOS = 2;
const BTN = { y: 0, w: 130, h: 50 };

export default {
  id: 'align', name: 'Quatre en ligne', target: 2,
  rules: 'Touche une colonne pour y lâcher un pion. Aligne quatre pions. 2 manches gagnantes.',
  childHelp: `Enfant : ${HINTS} indices et ${UNDOS} coups à reprendre par manche.`,
  icon: (f, b, a) => `<rect x="-52" y="-52" width="104" height="104" rx="13" fill="${f}"/>${Array.from({ length: 16 }, (_, i) => `<circle cx="${-37.5 + (i % 4) * 25}" cy="${-37.5 + (i >> 2) * 25}" r="9.5" fill="${(i % 4) + (i >> 2) === 3 ? a : b}"/>`).join('')}`,
  create(m) {
    const x0 = (W - COLS * CELL) / 2, y0 = (m.h - ROWS * CELL) / 2;
    BTN.y = (ROWS * CELL) / 2 + 62;
    const btnX = i => W / 2 + (i ? 8 : -8 - BTN.w);
    // En duel inégal, l'enfant commence ; ensuite on alterne.
    const first = m.isChild(1) && !m.isChild(0) ? 1 : 0;
    let board, turn, history, fall, line, hint, aids, endT, think;

    const at = (c, r) => [x0 + (c + 0.5) * CELL, y0 + (ROWS - r - 0.5) * CELL];

    function drop(c) {
      if (!canPlay(board, c)) return;
      board[c].push(turn);
      history.push(c);
      hint = null;
      fall = { c, r: board[c].length - 1, y: y0 - CELL / 2, v: 0 };
    }

    return {
      start(round) {
        board = emptyBoard(); history = []; fall = line = hint = null; endT = think = 0;
        turn = (first + round) % 2;
        aids = [0, 1].map(() => ({ hints: HINTS, undos: UNDOS }));
      },
      down(_, pt) {
        if (fall || line || endT || (m.bot && turn === 1)) return;
        // Seul le joueur dont c'est le tour peut utiliser ses aides.
        if (m.isChild(turn)) {
          const q = m.toSide(turn, pt);
          const i = [0, 1].find(n => q.x >= btnX(n) && q.x <= btnX(n) + BTN.w && q.y >= BTN.y && q.y <= BTN.y + BTN.h);
          const a = aids[turn];
          if (i === 0 && a.hints && hint === null) { a.hints--; hint = bestMove(board, turn); m.sfx('flip'); }
          if (i === 1 && a.undos && history.length >= 2) {
            a.undos--; hint = null;
            board[history.pop()].pop(); board[history.pop()].pop();
            m.sfx('drop');
          }
          if (i !== undefined) return;
        }
        if (Math.abs(pt.y - m.h / 2) > (ROWS * CELL) / 2 + 40) return;
        drop(Math.floor((pt.x - x0) / CELL));
      },
      update(dt) {
        if (m.bot && turn === 1 && !fall && !line && !endT && (think += dt) > 0.6) {
          think = 0;
          const free = Array.from({ length: COLS }, (_, c) => c).filter(c => canPlay(board, c));
          drop(Math.random() < SLIPS[m.bot] ? free[Math.floor(Math.random() * free.length)] : bestMove(board, turn, { easy: 1, medium: 3, hard: 6 }[m.bot]));
        }
        if (fall) {
          fall.v += 2600 * dt; fall.y += fall.v * dt;
          if (fall.y >= at(fall.c, fall.r)[1]) {
            line = lineFrom(board, fall.c);
            fall = null;
            m.sfx('drop'); m.buzz(15);
            if (line) { endT = 1; m.sfx('clear'); } else if (isFull(board)) endT = 0.6; else turn = 1 - turn;
          }
        } else if (endT && (endT -= dt) <= 0) {
          endT = 0.01;
          m.win(line ? turn : null, 'Aligné !');
        }
      },
      draw(g) {
        const bw = COLS * CELL, bh = ROWS * CELL;
        rounded(g, x0 - 6, y0 - 6, bw + 12, bh + 12, 20, COLORS.board);
        for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
          const falling = fall && fall.c === c && fall.r === r;
          const q = falling ? undefined : board[c][r];
          disc(g, ...at(c, r), R, q === undefined ? (c === hint ? COLORS.hint : COLORS.board2) : COLORS.fg[q]);
        }
        if (fall) disc(g, at(fall.c, 0)[0], fall.y, R, COLORS.fg[turn]);
        if (line) for (const [c, r] of line) disc(g, ...at(c, r), R * 0.45, COLORS.accent);
        for (const p of m.seats) m.side(p, () => {
          const mine = p === turn && !line;
          if (m.phase === 'play') m.text(mine ? 'À toi !' : m.bot ? 'Je réfléchis…' : 'Patiente…', W / 2, bh / 2 + 34, mine ? 32 : 22, mine ? COLORS.fg[p] : COLORS.grey);
          if (!m.isChild(p)) return;
          const a = aids[p];
          [[`Indice ×${a.hints}`, a.hints > 0 && hint === null], [`Reprendre ×${a.undos}`, a.undos > 0 && history.length >= 2]].forEach(([s, ok], i) => {
            g.globalAlpha = mine && ok ? 1 : 0.35;
            rounded(g, btnX(i), BTN.y, BTN.w, BTN.h, 14, COLORS.fg[p]);
            m.text(s, btnX(i) + BTN.w / 2, BTN.y + BTN.h / 2, 18, COLORS.bg[p]);
            g.globalAlpha = 1;
          });
        });
      },
    };
  },
};
