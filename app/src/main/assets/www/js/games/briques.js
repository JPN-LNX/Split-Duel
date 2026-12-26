import { W, COLORS, ballAt, disc, drawMat, matOf, rounded } from '../engine.js';
import { COLS, Wall, R, PADDLE } from './briques-logic.js';

export default {
  id: 'briques', name: 'Casse-briques', target: 2, holdOnStart: true,
  rules: 'Glisse le doigt sur ton tapis pour bouger ta raquette. 1 point par brique cassée, 3 si l’autre rate une balle. Le mur tombé, le meilleur gagne.',
  childHelp: 'Enfant : grande raquette, balles plus lentes, et 5 points d’avance.',
  icon: (f, b, a) => `${[[-54, -46, f], [-16, -46, a], [22, -46, f], [-54, -24, a], [22, -24, a], [-54, -2, f]].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="33" height="17" rx="4" fill="${c}"/>`).join('')}<circle cx="6" cy="8" r="9" fill="${a}"/><path d="M14 18L24 30" stroke="${f}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 8"/><rect x="-6" y="40" width="58" height="13" rx="6.5" fill="${f}"/>`,
  create(m) {
    const finger = [null, null];
    let s, done;
    return {
      get state() { return s; }, // lu par le téléphone (bots.js) et les tests
      start() { s = new Wall(W, m.h, [m.isChild(0), m.isChild(1)], Math.random, { mats: [matOf(m, 0), matOf(m, 1)] }); done = false; },
      down(p, pt) { finger[p] = pt.id; s.move(p, pt.x); },
      move(p, pt) { if (finger[p] === pt.id) s.move(p, pt.x); },
      update(dt) {
        if (done) return;
        for (const e of s.tick(dt)) {
          if (e.type === 'brick') { m.sfx('crumb'); m.burst(e.x, e.y, COLORS.accent, 6, 130); }
          if (e.type === 'pad') m.sfx('hit');
          if (e.type === 'wall') m.sfx('wall');
          if (e.type === 'gift') { m.sfx('clear'); m.buzz(20); m.burst(e.x, e.y, COLORS.hint, 12, 160); }
          if (e.type === 'lost') { m.sfx('hurt'); m.buzz(60); }
        }
        const w = s.winner();
        if (w !== undefined) { done = true; m.win(w, 'Gagné !'); }
      },
      draw(g) {
        // Points de la manche, en grand et en gris derrière le jeu.
        for (const p of [0, 1]) m.side(p, () => {
          g.globalAlpha = 0.45;
          m.text(String(s.pads[p].n), W / 2, m.h / 4 + 6, 88, COLORS.grey);
          g.globalAlpha = 1;
        });
        s.bricks.forEach((q, i) => {
          if (!q) return;
          const k = s.rect(i);
          rounded(g, k.x + 1.5, k.y + 1.5, s.bw - 3, s.bh - 3, 4, (i + Math.floor(i / COLS)) % 2 ? COLORS.deep : COLORS.accent);
          if (q === 2) disc(g, k.x + s.bw / 2, k.y + s.bh / 2, 4.5, COLORS.bg[0]);
        });
        for (const k of s.gifts) {
          rounded(g, k.x - 17, k.y - 11, 34, 22, 11, COLORS.accent);
          if (k.kind === 'wide') rounded(g, k.x - 11, k.y - 2.5, 22, 5, 2.5, COLORS.bg[0]);
          else for (const d of [-5, 5]) disc(g, k.x + d, k.y, 4, COLORS.bg[0]);
        }
        for (const p of [0, 1]) {
          const a = s.half(p), y = s.padY(p);
          rounded(g, s.pads[p].x - a, y - PADDLE / 2, a * 2, PADDLE, 7, COLORS.fg[p]);
          if (s.pads[p].wide > 0) rounded(g, s.pads[p].x - a * 0.4, y - 2, a * 0.8, 4, 2, COLORS.accent);
        }
        // Cœur de la balle : la couleur de celui qui marquera.
        for (const b of s.balls) if (b.x !== undefined) { ballAt(g, b.x, b.y, R, COLORS.accent); ballAt(g, b.x, b.y, 4, COLORS.fg[b.p]); }
        for (const p of [0, 1]) drawMat(g, m, p, p ? W - s.pads[p].x : s.pads[p].x);
      },
    };
  },
};
