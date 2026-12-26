import { W, COLORS, disc, rounded } from '../engine.js';
import { makeCourse, makeRunner, press, stepRunner, BODY, SPIKE } from './race-logic.js';

const RX = 92, TALL = 62;

const runnerIcon = c => `<path fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" d="M2-36L-4-18L8-9L4 0M-4-18L-12-6L-24-5M2-34L-12-32L-18-22M2-34L12-25L22-29"/><circle cx="7" cy="-48" r="8.5" fill="${c}"/>`;

export default {
  id: 'race', name: 'Course renversée', target: 3, scoreInverted: true,
  rules: 'Touche ta moitié d’écran pour changer de bord. Évite les pics et les trous. 3 manches gagnantes.',
  childHelp: 'Enfant : tu cours moins vite et tu as 3 vies au lieu d’une.',
  icon: (f, b, a) => `<path d="M-60-54H60M-60 54H60" stroke="${f}" stroke-width="7" stroke-linecap="round"/><g transform="translate(-26 46)">${runnerIcon(f)}</g><g transform="translate(24 -46) scale(1 -1)">${runnerIcon(a)}</g>`,
  create(m) {
    const lane = m.h / 2, top = 48, height = Math.min(lane - 122, 270);
    const floor = top + height;
    let course, run, legs, out;

    /** Coureur, pieds en y = 0. Il bascule pendant qu'il change de bord. */
    function runner(g, r, p) {
      const k = r.y / (height - BODY * 2), sy = 1 - 2 * k;
      g.save();
      g.translate(RX, floor - TALL / 2 - k * (height - TALL));
      g.scale(1, Math.abs(sy) < 0.1 ? 0.1 : sy);
      g.translate(0, TALL / 2 - 4);
      const a = r.grounded ? Math.sin(legs[p]) : 0.9;
      g.strokeStyle = COLORS.fg[p]; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round';
      const limb = (x, y, a1, a2, len) => {
        const x1 = x + Math.sin(a1) * len, y1 = y + Math.cos(a1) * len;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.lineTo(x1 + Math.sin(a2) * len, y1 + Math.cos(a2) * len); g.stroke();
      };
      limb(-3, -23, a * 0.9, a * 0.9 - 0.7, 12);   // jambes : le tibia reste en arrière
      limb(-3, -23, -a * 0.9, -a * 0.9 - 0.7, 12);
      limb(2, -39, a, a + 1.2, 9);                 // bras
      limb(2, -39, -a, -a + 1.2, 9);
      g.beginPath(); g.moveTo(-3, -23); g.lineTo(2, -39); g.stroke();
      disc(g, 6, -51, 8.5, COLORS.fg[p]);
      g.restore();
    }

    return {
      get state() { return { run, course, height }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        course = makeCourse((Math.random() * 2 ** 31) | 0, height);
        run = [0, 1].map(p => makeRunner(m.isChild(p) ? 3 : 1, m.isChild(p) ? 0.76 : 1));
        legs = [0, 0]; out = false;
      },
      down(p) { press(run[p]); },
      update(dt) {
        const hurt = [];
        for (const p of [0, 1]) {
          legs[p] += dt * 17;
          const e = stepRunner(run[p], course, height, dt);
          if (e === 'flip') m.sfx('flip');
          if (e === 'hit') { hurt.push(p); m.sfx('hurt'); m.buzz(70); }
        }
        for (const p of hurt) {
          const y = lane + (p ? -1 : 1) * (floor - run[p].y - BODY);
          m.burst(p ? W - RX : RX, y, COLORS.accent, 18);
        }
        const dead = [0, 1].filter(p => run[p].lives <= 0);
        if (dead.length) m.win(dead.length === 2 ? null : 1 - dead[0], 'Tu as tenu !');
      },
      draw(g) {
        for (const p of [0, 1]) m.side(p, () => {
          const r = run[p], ink = COLORS.fg[p], paper = COLORS.bg[p];
          g.fillStyle = COLORS.board2;
          g.fillRect(0, 0, W, top); g.fillRect(0, floor, W, lane - floor);
          g.fillStyle = ink; g.fillRect(0, top - 5, W, 5); g.fillRect(0, floor, W, 5);
          for (const o of course.ensure(r.d + 700)) {
            const x = o.x - r.d + RX;
            if (x > W) break;
            if (x + o.w < 0) continue;
            if (o.hole) {
              g.fillStyle = paper;
              if (o.side) g.fillRect(x, 0, o.w, top + 0.5); else g.fillRect(x, floor - 0.5, o.w, lane - floor + 1);
            } else {
              g.fillStyle = COLORS.accent;
              const n = Math.round(o.w / 26), base = o.side ? top : floor, tip = o.side ? top + SPIKE : floor - SPIKE;
              g.beginPath();
              for (let i = 0; i < n; i++) { g.moveTo(x + i * 26, base); g.lineTo(x + i * 26 + 13, tip); g.lineTo(x + i * 26 + 26, base); }
              g.fill();
            }
          }
          if (r.lives > 0 && (!r.safe || Math.floor(r.safe * 10) % 2)) runner(g, r, p);
          const max = m.isChild(p) ? 3 : 1, y = lane - 34;
          rounded(g, 12, y - 18, max * 26 + 12, 36, 10, ink);
          for (let i = 0; i < max; i++) disc(g, 31 + i * 26, y, 9, i < r.lives ? COLORS.accent : COLORS.grey);
          rounded(g, W - 100, y - 18, 88, 36, 10, ink);
          m.text(`${Math.floor(r.d / 40)} m`, W - 22, y + 1, 22, paper, 'right');
          rounded(g, p ? 4 : W - 42, 6, 38, 36, 10, ink);
        });
      },
    };
  },
};
