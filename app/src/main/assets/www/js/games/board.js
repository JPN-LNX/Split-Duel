// Déroulement commun aux jeux de plateau : tours, indices, coups à reprendre et fin de partie.
import { W, COLORS, rounded } from '../engine.js';
import { best, phoneMove } from './search.js';

const BW = 130, BH = 50;

/**
 * o.G : règles (voir search.js)       o.init(manche, premier) : état de départ
 * o.half : demi-hauteur du plateau    o.pick(état, point, ui) : coup choisi, ou null
 * o.draw(g, état, ui) : le plateau    o.info(état, p) : petit texte à côté du tour
 * o.pause : secondes pour regarder la position finale (1 par défaut)
 * o.casual(état) : coups que le téléphone peut jouer par erreur (tous par défaut)
 * o.hints, o.undos, o.depth : aides du niveau Enfant
 */
export function boardGame(m, o) {
  const { G } = o, y = o.half + 60;
  const btnX = i => W / 2 + (i ? 8 : -8 - BW);
  // En duel inégal, l'enfant commence ; ensuite on alterne.
  const first = m.isChild(1) && !m.isChild(0) ? 1 : 0;
  let s, past, aids, endT, ui, rest = 0, think = 0;

  function aid(i) {
    const p = s.turn, a = aids[p];
    if (i === 0 && a.hints && ui.hint === null) {
      a.hints--;
      ui.hint = best(G, s, o.depth); ui.selected = null;
      m.sfx('flip');
    }
    if (i === 1 && a.undos && past.some(q => q.turn === p)) {
      a.undos--;
      while (past.at(-1).turn !== p) past.pop();
      while (past.at(-1)?.turn === p) s = past.pop();
      ui = { hint: null, selected: null, last: null };
      m.sfx('drop');
    }
  }

  function play(mv) {
    past.push(s);
    s = G.play(s, mv);
    rest = 0.2; // un double appui ne joue pas à la place de l'autre
    think = 0;
    ui = { hint: null, selected: null, last: mv };
    m.sfx('drop'); m.buzz(15);
    if (G.winner(s) !== undefined) { endT = o.pause ?? 1; m.sfx('clear'); }
  }

  return {
    get state() { return s; }, // lu par les tests
    start(round) {
      s = o.init(round, (first + round) % 2);
      past = []; endT = rest = think = 0;
      aids = [0, 1].map(() => ({ hints: o.hints, undos: o.undos }));
      ui = { hint: null, selected: null, last: null };
    },
    down(_, pt) {
      if (endT || rest > 0 || (m.bot && s.turn === 1)) return;
      if (m.isChild(s.turn)) {
        const q = m.toSide(s.turn, pt);
        const i = [0, 1].find(n => q.x >= btnX(n) && q.x <= btnX(n) + BW && q.y >= y && q.y <= y + BH);
        if (i !== undefined) return aid(i);
      }
      const mv = o.pick(s, pt, ui);
      if (mv === null || mv === undefined) return;
      play(mv);
    },
    update(dt) {
      rest -= dt;
      // Le téléphone laisse le temps de voir son coup précédent et le tien.
      if (m.bot && !endT && s.turn === 1 && (think += dt) > 0.7) play(phoneMove(G, s, m.bot, o.depth, { casual: o.casual }));
      if (endT && (endT -= dt) <= 0) {
        endT = 0.01;
        const w = G.winner(s);
        o.ended?.(w);
        m.win(w, 'Gagné !');
      }
    },
    draw(g) {
      o.draw(g, s, ui);
      for (const p of m.seats) m.side(p, () => {
        const mine = p === s.turn && !endT, info = o.info?.(s, p) ?? '';
        if (m.phase === 'play') m.text((mine ? 'À toi !' : endT ? '' : m.bot ? 'Je réfléchis…' : 'Patiente…') + (info && `  ${info}`), W / 2, o.half + 34, mine ? 30 : 22, mine ? COLORS.fg[p] : COLORS.grey);
        if (!m.isChild(p)) return;
        const a = aids[p];
        [[`Indice ×${a.hints}`, a.hints > 0 && ui.hint === null], [`Reprendre ×${a.undos}`, a.undos > 0 && past.some(q => q.turn === p)]].forEach(([t, ok], i) => {
          g.globalAlpha = mine && ok ? 1 : 0.35;
          rounded(g, btnX(i), y, BW, BH, 14, COLORS.fg[p]);
          m.text(t, btnX(i) + BW / 2, y + BH / 2, 18, COLORS.bg[p]);
          g.globalAlpha = 1;
        });
      });
    },
  };
}
