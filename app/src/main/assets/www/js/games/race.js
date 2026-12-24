import { W, COLORS, disc, rounded } from '../engine.js';
import { makeCourse, makeRunner, press, stepRunner, BODY, SPIKE } from './race-logic.js';
import { icon } from './icon.js';

const RX = 92, SLAB = 20;

const buddy = (x, y, c, flip) => `<g transform="translate(${x} ${y}) scale(1 ${flip ? -1 : 1})"><path stroke="#1d1740" stroke-width="4" stroke-linecap="round" d="M-2-8l-7 8M3-8l7 6"/><rect x="-9" y="-27" width="19" height="20" rx="8" fill="${c}" stroke="#1d1740" stroke-width="3"/><circle cx="4" cy="-20" r="2.5" fill="#1d1740"/></g>`;

export default {
  id: 'race', name: 'Course renversée', target: 3,
  rules: 'Touche ta moitié d’écran pour changer de bord. Évite les pics et les trous. 3 manches gagnantes.',
  childHelp: 'Enfant : tu cours moins vite et tu as 3 vies au lieu d’une.',
  icon: icon(`<path fill="#fff4dc" d="M-90 14h340v82H-90z"/><path fill="#1d1740" d="M-90 8h340v9H-90zM-90 93h196v9H-90zM138 93h112v9H138zM88 17h24l-12 18z"/>${buddy(52, 93, '#ff5a52', false)}${buddy(66, 17, '#2f73ff', true)}`),
  create(m) {
    const lane = m.h / 2, top = 62, height = Math.min(lane - 136, 270);
    const floor = top + height;
    let course, run, legs, out;

    function buddyAt(g, r, p) {
      const y = floor - r.y;
      g.save();
      g.translate(RX, y - BODY);
      g.scale(1, r.side ? -1 : 1);
      if (!r.grounded) g.rotate(-0.25);
      g.strokeStyle = COLORS.ink; g.lineWidth = 5; g.lineCap = 'round';
      const a = r.grounded ? Math.sin(legs[p]) : 0.8;
      g.beginPath();
      g.moveTo(-3, 6); g.lineTo(-3 + a * 11, 17); g.moveTo(4, 6); g.lineTo(4 - a * 11, 17);
      g.moveTo(-8, -4); g.lineTo(-15, 2 + a * 5);
      g.stroke();
      rounded(g, -13, -21, 27, 30, 11, COLORS.ink);
      rounded(g, -10, -18, 21, 24, 8, COLORS.p[p]);
      disc(g, 5, -9, 4.5, '#fff'); disc(g, 6.5, -9, 2.2, COLORS.ink);
      rounded(g, -13, -20, 27, 6, 3, COLORS.yellow); // bandeau
      g.restore();
    }

    return {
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
          m.burst(p ? W - RX : RX, y, COLORS.p[p], 18);
        }
        const dead = [0, 1].filter(p => run[p].lives <= 0);
        if (dead.length) m.win(dead.length === 2 ? null : 1 - dead[0], 'Tu as tenu !');
      },
      draw(g) {
        for (const p of [0, 1]) m.side(p, () => {
          const r = run[p];
          g.fillStyle = COLORS.cream; g.fillRect(0, top, W, height);
          g.fillStyle = '#f3dfb4'; // colonnes du décor
          for (let x = -((r.d * 0.5) % 110); x < W; x += 110) g.fillRect(x, top, 34, height);
          g.fillStyle = COLORS.ink;
          g.fillRect(0, top - SLAB, W, SLAB); g.fillRect(0, floor, W, SLAB);
          for (const o of course.ensure(r.d + 700)) {
            const x = o.x - r.d + RX;
            if (x > W) break;
            if (x + o.w < 0) continue;
            if (o.hole) {
              g.fillStyle = COLORS.p[p];
              g.fillRect(x, o.side ? top - SLAB - 1 : floor - 0.5, o.w, SLAB + 1.5);
            } else {
              g.fillStyle = COLORS.dark[p];
              const n = Math.round(o.w / 26), base = o.side ? top : floor, tip = o.side ? top + SPIKE : floor - SPIKE;
              g.beginPath();
              for (let i = 0; i < n; i++) { g.moveTo(x + i * 26, base); g.lineTo(x + i * 26 + 13, tip); g.lineTo(x + i * 26 + 26, base); }
              g.fill();
            }
          }
          if (r.lives > 0 && (!r.safe || Math.floor(r.safe * 10) % 2)) buddyAt(g, r, p);
          const max = m.isChild(p) ? 3 : 1;
          for (let i = 0; i < max; i++) disc(g, 30 + i * 26, floor + SLAB + 24, 9, i < r.lives ? COLORS.yellow : COLORS.dark[p]);
          m.text(`${Math.floor(r.d / 40)} m`, W - 24, floor + SLAB + 25, 24, '#fff', 'right');
        });
      },
    };
  },
};
