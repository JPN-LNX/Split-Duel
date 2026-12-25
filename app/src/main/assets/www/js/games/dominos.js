import { W, COLORS, disc, rounded } from '../engine.js';
import { HAND, Table, layout, points } from './dominos-logic.js';

const LEFT = 40, WIDTH = W - 2 * LEFT, ZONE = 148, FEW = 4;
const BW = 128, BH = 34;
// Points d'un demi-domino, sur une grille de -1 à 1.
const DIAG = [[-1, -1], [1, 1]], OTHER = [[-1, 1], [1, -1]], MID = [[0, 0]], SIDE = [[-1, 0], [1, 0]];
const PIPS = [[], MID, DIAG, [...DIAG, ...MID], [...DIAG, ...OTHER], [...DIAG, ...OTHER, ...MID], [...DIAG, ...OTHER, ...SIDE]];

/** Domino centré en x, y. s : demi-longueur. À l'angle 0, la moitié a est à gauche. */
function tile(g, t, x, y, s, angle, color, ink) {
  const w = s * 2 - 2, h = s - 2;
  g.save();
  g.translate(x, y); g.rotate(angle);
  rounded(g, -w / 2, -h / 2, w, h, s * 0.2, color);
  g.fillStyle = ink;
  g.globalAlpha *= 0.55; g.fillRect(-0.75, -h * 0.36, 1.5, h * 0.72); g.globalAlpha /= 0.55;
  [t.a, t.b].forEach((n, i) => {
    for (const [px, py] of PIPS[n]) {
      g.beginPath(); g.arc((i ? s / 2 : -s / 2) + px * s * 0.25, py * s * 0.25, s * 0.098, 0, 7); g.fill();
    }
  });
  g.restore();
}

export default {
  id: 'dominos', name: 'Dominos', target: 2,
  rules: 'Pose un doigt sur tes dominos pour les voir, et cache-les de l’autre main. Glisse sur le plateau celui que tu joues. 2 manches gagnantes.',
  childHelp: `Enfant : tu commences avec ${FEW} dominos au lieu de ${HAND}, et ceux que tu peux jouer sont marqués.`,
  icon: (f, b, a) => `<g transform="rotate(-14)"><rect x="-49" y="-40" width="42" height="84" rx="10" fill="${f}"/><path d="M-40 2h24" stroke="${b}" stroke-width="3" stroke-linecap="round"/><g fill="${b}"><circle cx="-38" cy="-29" r="4.5"/><circle cx="-28" cy="-19" r="4.5"/><circle cx="-18" cy="-9" r="4.5"/><circle cx="-38" cy="13" r="4.5"/><circle cx="-18" cy="33" r="4.5"/></g></g><g transform="rotate(12)"><rect x="8" y="-46" width="42" height="84" rx="10" fill="${a}"/><path d="M17-4h24" stroke="${b}" stroke-width="3" stroke-linecap="round"/><g fill="${b}"><circle cx="29" cy="-25" r="4.5"/><circle cx="19" cy="7" r="4.5"/><circle cx="39" cy="7" r="4.5"/><circle cx="19" cy="27" r="4.5"/><circle cx="39" cy="27" r="4.5"/></g></g>`,
  create(m) {
    const H = m.h / 2, top = H - ZONE, band = top - 21, tall = 2 * (band - 21);
    const first = m.isChild(1) && !m.isChild(0) ? 1 : 0;
    const counts = [0, 1].map(p => (m.isChild(p) ? FEW : HAND));
    let s, fingers, place, passT, endT, think;

    /** Places des dominos en main, dans le repère du joueur. */
    function slots(n) {
      const rows = n > 9 ? 2 : 1, cols = Math.max(7, Math.ceil(n / rows)), cw = Math.min(50, (W - 24) / cols);
      const size = Math.min(cw - 5, rows > 1 ? 32 : 46), rh = size * 2 + 5, y0 = top + ZONE / 2 - 2;
      return { size, at: Array.from({ length: n }, (_, i) => {
        const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
        return { x: W / 2 + (i % cols - (inRow - 1) / 2) * cw, y: y0 + (row - (rows - 1) / 2) * rh };
      }) };
    }
    /** Domino sous le doigt, ou null. */
    function under(p, x, y) {
      const { size, at } = slots(s.hands[p].length);
      const i = at.findIndex(q => Math.abs(q.x - x) <= size / 2 + 3 && Math.abs(q.y - y) <= size + 3);
      return s.hands[p][i] ?? null;
    }
    const lifted = () => [...fingers.values()].find(f => f.taken);
    const relay = () => { place = layout(s.chain, s.first, WIDTH - 12, tall - 8); passT = 1.4; };
    const spot = q => [W / 2 + q.x, H + q.y];

    function follow(f, pt) {
      const q = m.toSide(f.p, pt);
      f.pt = pt; f.x = q.x; f.y = q.y;
      if (f.taken || f.y >= f.floor - 22) {
        if (!f.taken) { f.tile = under(f.p, f.x, f.floor) ?? f.tile; f.floor = Math.max(f.floor, f.y); }
        return;
      }
      // Le doigt monte : il prend le domino, s'il peut être joué.
      if (!f.tile || f.refused || endT) return;
      if (s.turn === f.p && !lifted() && s.sides(f.tile).length) { f.taken = true; m.sfx('flip'); }
      else { f.refused = true; m.sfx('bump'); }
    }
    /** Bout visé : le plus proche du doigt parmi ceux qui conviennent. */
    function aim(f) {
      const far = side => Math.hypot(...spot(place.ends[side]).map((v, i) => v - (i ? f.pt.y : f.pt.x)));
      return s.sides(f.tile).sort((x, y) => far(x) - far(y))[0];
    }

    return {
      get state() { return s; }, // lu par les tests
      start(round) {
        s = new Table(Math.random, (first + round) % 2, counts);
        fingers = new Map(); endT = think = 0;
        relay();
      },
      down(p, pt) {
        const q = m.toSide(p, pt);
        if (!endT && p === s.turn && s.mustDraw() && Math.abs(q.y - band) <= BH / 2 + 6 && q.x > W - LEFT - BW - 8) {
          s.draw(); passT = 1.4;
          m.sfx('drop'); m.buzz(10);
          return;
        }
        if (q.y >= top) fingers.set(pt.id, { p, pt, x: q.x, y: q.y, floor: q.y, tile: under(p, q.x, q.y) });
      },
      move(_, pt) { const f = fingers.get(pt.id); if (f) follow(f, pt); },
      up(_, pt) {
        const f = fingers.get(pt.id);
        fingers.delete(pt.id);
        if (!f?.taken || f.y >= top - 4 || endT || m.phase !== 'play') return;
        if (!s.play(f.tile, aim(f))) return;
        relay();
        m.sfx('drop'); m.buzz(15);
      },
      update(dt) {
        if (endT) {
          if ((endT -= dt) <= 0) { endT = 0.01; m.win(s.winner(), 'Gagné !'); }
          return;
        }
        if (s.winner() !== undefined) { endT = 2.2; m.sfx('clear'); return; }
        if (m.bot && s.turn === 1 && !s.mustPass() && (think += dt) > 0.9) {
          think = 0;
          if (s.mustDraw()) { s.draw(); m.sfx('drop'); return; }
          const { tile: t, side } = s.pick(m.bot);
          s.play(t, side); relay();
          m.sfx('drop'); m.buzz(15);
          return;
        }
        if (s.mustPass() && (passT -= dt) <= 0) { s.pass(); passT = 1.4; m.sfx('bump'); }
      },
      draw(g) {
        rounded(g, LEFT, H - tall / 2, WIDTH, tall, 14, COLORS.board);
        s.chain.forEach((t, i) => tile(g, t, ...spot(place.spots[i]), place.size, place.spots[i].angle, COLORS.fg[t.by], COLORS.bg[0]));
        const f = lifted();
        if (f) for (const side of s.sides(f.tile)) {
          const best = side === aim(f) && f.y < top - 4;
          disc(g, ...spot(place.ends[side]), best ? 9 : 6, best ? COLORS.accent : COLORS.hint);
        }
        const over = endT > 0 || m.phase === 'banner';
        for (const p of [0, 1]) m.side(p, () => {
          const mine = p === s.turn && !over, hand = s.hands[p];
          // Dès qu'un domino est pris, le reste de la main se cache de nouveau.
          const seen = over || (m.bot && !p) || (m.phase === 'play' && f?.p !== p && [...fingers.values()].some(q => q.p === p));
          if (m.phase !== 'countdown' && m.seats.includes(p)) {
            const need = mine && s.mustDraw();
            const say = over ? `${points(hand)} point${points(hand) > 1 ? 's' : ''} en main` : !mine ? (m.bot ? 'Je réfléchis…' : 'Patiente…') : s.mustPass() ? 'Tu passes' : need ? 'Rien à poser' : 'À toi !';
            m.text(say, need ? 122 : W / 2, band, mine ? 25 : 20, mine ? COLORS.fg[p] : COLORS.grey);
            if (need) {
              rounded(g, W - LEFT - BW, band - BH / 2, BW, BH, 12, COLORS.fg[p]);
              m.text(`Piocher (${s.pile.length})`, W - LEFT - BW / 2, band, 18, COLORS.bg[p]);
            }
          }
          const { size, at } = slots(hand.length);
          hand.forEach((t, i) => {
            const { x, y } = at[i], held = [...fingers.values()].some(q => q.tile === t);
            if (f?.tile === t) return;
            if (!seen) {
              rounded(g, x - size / 2 + 1, y - size + 1, size - 2, size * 2 - 2, size * 0.2, COLORS.fg[p]);
              disc(g, x, y, size * 0.16, COLORS.bg[p]);
              return;
            }
            const usable = mine && m.isChild(p) && s.sides(t).length;
            if (usable) rounded(g, x - size / 2 - 2, y - size - 2, size + 4, size * 2 + 4, size * 0.26, COLORS.accent);
            tile(g, t, x, y - (held && !over ? 5 : 0), size, Math.PI / 2, COLORS.fg[p], COLORS.bg[p]);
          });
          // Le domino tenu passe au-dessus du doigt, pour rester visible.
          if (f?.p === p) tile(g, f.tile, f.x, f.y - 46, 30, Math.PI / 2, COLORS.accent, COLORS.dark);
        });
      },
    };
  },
};
