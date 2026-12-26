import { W, COLORS, disc, rounded, seeded } from '../engine.js';
import { progress } from './progress.js';

const GOAL = 15, COLS = 3, ROWS = 3, POP = 0.09;

export default {
  id: 'taupes', name: 'Tape-taupe', target: 2,
  rules: `Tape les taupes de ta moitié, jamais les hérissons orange. ${GOAL} taupes pour la manche. 2 manches gagnantes.`,
  childHelp: 'Enfant : tes taupes restent plus longtemps, et il n’y a pas de hérisson.',
  icon: (f, b, a) => `<ellipse cx="-8" cy="38" rx="46" ry="14" fill="none" stroke="${f}" stroke-width="6"/><path d="M-36 38V2a28 28 0 0 1 56 0V38Q-8 50-36 38z" fill="${f}"/><circle cx="-18" cy="2" r="5" fill="${b}"/><circle cx="2" cy="2" r="5" fill="${b}"/><circle cx="-8" cy="15" r="6.5" fill="${a}"/><g transform="translate(34 -30) rotate(38)"><rect x="-24" y="-13" width="36" height="26" rx="6" fill="${a}"/><rect x="-10" y="13" width="9" height="36" rx="4" fill="${a}"/></g>`,
  create(m) {
    const lane = m.h / 2, cw = 118, ch = (lane - 52) / ROWS, r = Math.min(46, ch / 2 - 5);
    const at = c => ({ x: W / 2 + ((c % COLS) - 1) * cw, y: 46 + (Math.floor(c / COLS) + 0.5) * ch });
    let s, time;
    const stay = p => (m.isChild(p) ? 1.6 : Math.max(0.6, 0.95 - time * 0.006));

    return {
      get state() { return { s, at }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        const seed = (Math.random() * 2 ** 31) | 0;
        time = 0;
        // Même suite de trous pour les deux joueurs.
        s = [0, 1].map(() => ({ rnd: seeded(seed), next: 0.2, up: [], n: 0 }));
      },
      down(p, pt) {
        const q = m.toSide(p, pt), me = s[p];
        const hit = me.up.find(o => !o.hit && Math.hypot(at(o.c).x - q.x, at(o.c).y - q.y) < r + 9);
        if (!hit) return;
        hit.hit = true; hit.t = hit.len - POP * 1.6;
        const a = at(hit.c), y = lane + (p ? -a.y : a.y), x = p ? W - a.x : a.x;
        m.burst(x, y, hit.trap ? COLORS.accent : COLORS.fg[p], 9, 150);
        if (hit.trap) { me.n = Math.max(0, me.n - 2); m.sfx('hurt'); m.buzz(70); return; }
        me.n++;
        m.sfx('bump'); m.buzz(20);
        if (me.n >= GOAL) m.win(p, 'Gagné !');
      },
      update(dt) {
        time += dt;
        for (const p of [0, 1]) {
          const me = s[p];
          for (const o of me.up) o.t += dt;
          me.up = me.up.filter(o => o.t < o.len);
          if ((me.next -= dt) > 0) continue;
          me.next = Math.max(0.42, 0.72 - time * 0.006);
          const c = Math.floor(me.rnd() * COLS * ROWS), trap = me.rnd() < 0.22 && !m.isChild(p);
          if (!me.up.some(o => o.c === c)) me.up.push({ c, trap, t: 0, len: stay(p) });
        }
      },
      draw(g) {
        for (const p of [0, 1]) m.side(p, () => {
          const ink = COLORS.fg[p], paper = COLORS.bg[p];
          progress(g, s[p].n / GOAL);
          for (let c = 0; c < COLS * ROWS; c++) {
            const { x, y } = at(c), o = s[p].up.find(q => q.c === c);
            g.strokeStyle = ink; g.lineWidth = 4;
            g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
            if (!o) continue;
            const k = Math.min(1, o.t / POP, (o.len - o.t) / POP);
            g.save();
            g.beginPath(); g.arc(x, y, r - 2, 0, 7); g.clip();
            g.translate(x, y + (1 - k) * r * 2 + 5);
            g.scale(r / 46, r / 46);
            if (o.trap) {
              g.fillStyle = COLORS.accent; // hérisson
              g.beginPath();
              for (let i = 0; i <= 18; i++) { const a = Math.PI + (i / 18) * Math.PI, d = i % 2 ? 41 : 30; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
              g.lineTo(30, 50); g.lineTo(-30, 50); g.fill();
              g.strokeStyle = COLORS.dark; g.lineWidth = 6; g.lineCap = 'round';
              g.beginPath(); g.moveTo(-17, -3); g.lineTo(-7, 7); g.moveTo(-7, -3); g.lineTo(-17, 7); g.moveTo(7, -3); g.lineTo(17, 7); g.moveTo(17, -3); g.lineTo(7, 7); g.stroke();
            } else {
              rounded(g, -28, -34, 56, 100, 28, ink);
              if (o.hit) { rounded(g, -17, -10, 11, 4, 2, paper); rounded(g, 6, -10, 11, 4, 2, paper); } else { disc(g, -11, -8, 5, paper); disc(g, 11, -8, 5, paper); }
              disc(g, 0, 6, 7, COLORS.accent);
            }
            g.restore();
          }
        });
      },
    };
  },
};
