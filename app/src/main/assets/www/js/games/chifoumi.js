import { W, COLORS, disc, rounded } from '../engine.js';
import { Fight, HEARTS } from './chifoumi-logic.js';

const THINK = 4, SHOW = 1.7, BW = 100, BH = 84, PH = 40;
const btnX = k => W / 2 + (k - 1) * (BW + 10) - BW / 2;
const POWERS = ['Bouclier', 'Soin +1', 'Double'];

// Signes dans un carré de 100, centrés : [forme, traits].
const ring = (x, y) => `M${x - 14} ${y}a14 14 0 1 0 28 0a14 14 0 1 0-28 0ZM${x - 7} ${y}a7 7 0 1 1 14 0a7 7 0 1 1-14 0Z`;
const SIGNS = [
  ['M-22-30Q-8-42 12-36L34-20Q44-8 40 10L30 30Q18 40-4 37L-30 30Q-44 20-41 0Z', 'M-20-12L-4-20M8 16L22 8'],
  ['M-26-42H14L32-24V36Q32 42 26 42H-26Q-32 42-32 36V-36Q-32-42-26-42Z', 'M-17-14H8M-17 4H17M-17 22H17'],
  [`M-24-44Q-14-38-9-26L9 12L0 20Q-20-12-24-44ZM24-44Q14-38 9-26L-9 12L0 20Q20-12 24-44Z${ring(-17, 26)}${ring(17, 26)}`, ''],
];
const HEART = 'M0 8C-14-2-9-11-4.5-10Q-1-9.5 0-6Q1-9.5 4.5-10C9-11 14-2 0 8Z';
const paths = {};
const path = d => (paths[d] ??= new Path2D(d));

function sign(g, k, x, y, size, color, ink) {
  const [body, lines] = SIGNS[k];
  g.save();
  g.translate(x, y); g.scale(size, size);
  g.fillStyle = color; g.fill(path(body));
  if (lines) { g.strokeStyle = ink; g.lineWidth = 6; g.lineCap = 'round'; g.stroke(path(lines)); }
  g.restore();
}

export default {
  id: 'chifoumi', name: 'Pierre, feuille, ciseaux', target: 2,
  rules: 'Touche ton signe en le cachant de la main. Gagner avec un signe débloque le pouvoir dessous. 2 manches gagnantes.',
  childHelp: `Enfant : ${HEARTS + 2} cœurs au lieu de ${HEARTS}, et un bouclier dès le départ.`,
  icon: (f, b, a) => `<g transform="translate(0 -26) scale(.55)"><path d="${SIGNS[0][0]}" fill="${f}"/></g><g transform="translate(-29 24) scale(.55)"><path d="${SIGNS[1][0]}" fill="${a}"/><path d="${SIGNS[1][1]}" stroke="${b}" stroke-width="6" stroke-linecap="round"/></g><g transform="translate(29 24) scale(.6)"><path d="${SIGNS[2][0]}" fill="${f}"/></g>`,
  create(m) {
    const H = m.h / 2, extra = Math.min(70, (H - 320) / 2);
    const heartsY = 124 + extra * 0.6, signY = 146 + extra, powerY = signY + BH + 10;
    let s, picks, clock, shown, result, endT, beep;

    function duel() {
      // Sans choix, le hasard décide : personne ne perd pour avoir hésité.
      shown = picks.map(k => k ?? Math.floor(Math.random() * 3));
      result = s.clash(...shown);
      clock = SHOW;
      const { w, lost } = result;
      m.sfx(w === null ? 'bump' : lost ? 'hit' : 'wall'); m.buzz(30);
      if (lost) m.burst(W / 2, H + (w ? 1 : -1) * 58, COLORS.fg[1 - w], 16);
      if (s.winner() !== undefined) endT = SHOW;
    }

    return {
      get state() { return { fight: s, picks, shown, clock, sign: k => ({ x: btnX(k) + BW / 2, y: signY + BH / 2 }), power: k => ({ x: btnX(k) + BW / 2, y: powerY + PH / 2 }) }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        s = new Fight([0, 1].map(p => m.isChild(p)));
        picks = [null, null]; shown = null; clock = THINK; endT = 0; beep = 0;
      },
      down(p, pt) {
        if (shown || endT) return;
        const q = m.toSide(p, pt), k = [0, 1, 2].find(n => q.x >= btnX(n) - 4 && q.x <= btnX(n) + BW + 4);
        if (k === undefined) return;
        if (q.y >= signY - 5 && q.y <= signY + BH + 4) { picks[p] = k; m.sfx('tick'); m.buzz(10); }
        else if (q.y > signY + BH + 4 && q.y <= powerY + PH + 8) m.sfx(s.use(p, k) ? 'flip' : 'bump');
      },
      update(dt) {
        clock -= dt;
        if (endT) { if ((endT -= dt) <= 0) { endT = 0.01; m.win(s.winner(), 'Gagné !'); } return; }
        if (shown) {
          if (clock <= 0) { shown = null; picks = [null, null]; clock = THINK; beep = 0; }
          return;
        }
        const n = Math.ceil(clock);
        if (n < 4 && n !== beep && n > 0) { beep = n; m.sfx('crumb'); }
        if (clock <= 0) duel();
      },
      draw(g) {
        for (const p of [0, 1]) m.side(p, () => {
          const ink = COLORS.fg[p], paper = COLORS.bg[p], won = shown && result.w === p, lostIt = shown && result.w === 1 - p;
          // Au milieu : le temps qui passe, puis les deux signes face à face.
          if (shown) {
            const grow = 1 + 0.25 * Math.max(0, 1 - (SHOW - clock) * 5);
            if (won) disc(g, W / 2, 54, 47, COLORS.accent);
            g.globalAlpha = lostIt ? 0.35 : 1;
            sign(g, shown[p], W / 2, 54, 0.78 * grow, won ? COLORS.dark : ink, won ? COLORS.accent : paper);
            g.globalAlpha = 1;
            const say = result.w === null ? 'Égalité' : won ? (result.lost > 1 ? 'Double !' : 'Bien joué !') : result.lost ? `−${result.lost} cœur${result.lost > 1 ? 's' : ''}` : 'Bloqué !';
            m.text(say, 92, 54, 19, won ? ink : COLORS.grey);
          } else if (m.phase === 'play') {
            rounded(g, W / 2 - 80, 26, 160, 8, 4, COLORS.board2);
            const part = Math.max(0, clock / THINK);
            if (part > 0.06) rounded(g, W / 2 - 80, 26, 160 * part, 8, 4, COLORS.accent);
            // On sait que l'autre a choisi, jamais quoi.
            m.text(picks[p] === null ? 'Choisis !' : 'C’est choisi', W / 2, 66, picks[p] === null ? 30 : 24, picks[p] === null ? ink : COLORS.grey);
          }
          for (let i = 0; i < s.max[p]; i++) {
            g.save();
            g.translate(W / 2 + (i - (s.max[p] - 1) / 2) * 32, heartsY); g.scale(1.25, 1.25);
            g.fillStyle = i < s.hearts[p] ? COLORS.accent : COLORS.board2;
            g.fill(path(HEART));
            g.restore();
          }
          for (let k = 0; k < 3; k++) {
            const x = btnX(k) + BW / 2, armed = s.armed[p][k], ready = s.owned[p][k];
            g.globalAlpha = shown ? 0.4 : 1;
            rounded(g, btnX(k), signY, BW, BH, 18, ink);
            sign(g, k, x, signY + BH / 2, 0.68, paper, ink);
            g.globalAlpha = 1;
            rounded(g, btnX(k), powerY, BW, PH, 13, armed ? COLORS.accent : ready ? COLORS.hint : COLORS.board2);
            m.text(armed ? `${POWERS[k]} !` : POWERS[k], x, powerY + PH / 2 + 1, 17, armed ? COLORS.dark : ready ? COLORS.dark : COLORS.grey);
          }
        });
      },
    };
  },
};
