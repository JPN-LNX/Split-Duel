import { W, COLORS, rounded } from '../engine.js';
import { question } from './calcul-logic.js';
import { progress } from './progress.js';

const GOAL = 8;

export default {
  id: 'calcul', name: 'Calcul rapide', target: 2,
  rules: `Touche la bonne réponse. Le premier à ${GOAL} gagne la manche. 2 manches gagnantes.`,
  childHelp: 'Enfant : des petites additions et soustractions, et une pause plus courte après une erreur.',
  icon: (f, b, a) => `<rect x="-50" y="-50" width="100" height="100" rx="14" fill="${f}"/><rect x="4" y="4" width="46" height="46" rx="10" fill="${a}"/><g stroke="${b}" stroke-width="7" stroke-linecap="round"><path d="M-37-25H-13M-25-37V-13M15-25H35M-34 17L-16 35M-16 17L-34 35"/></g><path d="M16 21H38M16 33H38" stroke="${f}" stroke-width="7" stroke-linecap="round"/>`,
  create(m) {
    const lane = m.h / 2, bw = 168, bh = Math.min(92, (lane - 160) / 2);
    const top = lane - 2 * bh - 26;
    const box = i => ({ x: W / 2 + (i % 2 ? 6 : -6 - bw), y: top + (i >> 1) * (bh + 12) });
    let s;
    const next = q => { q.q = question(m.isChild(q.p), Math.random); q.wrong = -1; };
    return {
      get players() { return s; }, // lu par les tests
      get state() { return { s, spot: i => ({ x: box(i).x + bw / 2, y: box(i).y + bh / 2 }) }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        s = [0, 1].map(p => ({ p, n: 0, wait: 0, rest: 0 }));
        s.forEach(next);
      },
      down(p, pt) {
        const q = s[p], k = m.toSide(p, pt);
        if (q.wait > 0 || q.rest > 0) return;
        const i = [0, 1, 2, 3].find(j => { const b = box(j); return k.x >= b.x && k.x <= b.x + bw && k.y >= b.y && k.y <= b.y + bh; });
        if (i === undefined) return;
        if (q.q.choices[i] === q.q.answer) {
          q.n++;
          m.sfx('clear'); m.buzz(15);
          if (q.n >= GOAL) m.win(p, 'Bravo !'); else { next(q); q.rest = 0.2; } // un double appui ne répond pas à la question suivante
        } else {
          q.wrong = i;
          q.wait = m.isChild(p) ? 0.7 : 1.5;
          m.sfx('hurt'); m.buzz(60);
        }
      },
      update(dt) {
        for (const q of s) {
          q.rest -= dt;
          if (q.wait > 0 && (q.wait -= dt) <= 0) next(q);
        }
      },
      draw(g) {
        for (const q of s) m.side(q.p, () => {
          const ink = COLORS.fg[q.p], paper = COLORS.bg[q.p];
          progress(g, q.n / GOAL);
          if (m.phase !== 'play') return;
          m.text(q.q.text, W / 2, (36 + top) / 2 + 2, 60, ink);
          q.q.choices.forEach((v, i) => {
            const b = box(i);
            const good = q.wait > 0 && v === q.q.answer;
            rounded(g, b.x, b.y, bw, bh, 16, good ? COLORS.accent : q.wait > 0 ? COLORS.grey : ink);
            m.text(String(v), b.x + bw / 2, b.y + bh / 2 + 1, 38, good ? COLORS.dark : paper);
          });
        });
      },
    };
  },
};
