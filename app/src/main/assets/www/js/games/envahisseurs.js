import { W, COLORS, clamp, disc, drawMat, matOf, rounded } from '../engine.js';

const COLS = 6, GAP = 44, DROP = 13, SHIP = 22, SEND = 3;

/** Petit envahisseur à antennes, dessiné pour l'appli. */
function alien(g, x, y, kind, color, eye, t) {
  const w = kind ? 11 : 13;
  rounded(g, x - w, y - 8, w * 2, 16, kind ? 8 : 5, color);
  g.strokeStyle = color; g.lineWidth = 3; g.lineCap = 'round';
  const k = Math.sin(t * 5 + x) * 2;
  g.beginPath();
  g.moveTo(x - 5, y - 8); g.lineTo(x - 8 - k, y - 14); g.moveTo(x + 5, y - 8); g.lineTo(x + 8 + k, y - 14);
  g.moveTo(x - 6, y + 8); g.lineTo(x - 7 + k, y + 13); g.moveTo(x + 6, y + 8); g.lineTo(x + 7 - k, y + 13);
  g.stroke();
  if (kind) { disc(g, x, y - 1, 4.4, eye); disc(g, x, y, 2, color); } else { disc(g, x - 5, y - 1, 2.8, eye); disc(g, x + 5, y - 1, 2.8, eye); }
}

export default {
  id: 'envahisseurs', name: 'Envahisseurs', target: 2, holdOnStart: true,
  rules: `Glisse le doigt sur ton tapis pour bouger ton canon, il tire tout seul. ${SEND} envahisseurs abattus en envoient un chez l’autre. 2 manches gagnantes.`,
  childHelp: 'Enfant : tu as 4 vies au lieu de 3, et tes envahisseurs avancent et tirent moins vite.',
  icon: (f, b, a) => `<g stroke="${f}" stroke-width="7" stroke-linecap="round"><path d="M-40-34L-46-50M-16-34L-10-50M-38 0V10M-18 0V10"/></g><rect x="-52" y="-36" width="48" height="36" rx="11" fill="${f}"/><circle cx="-38" cy="-20" r="6" fill="${b}"/><circle cx="-18" cy="-20" r="6" fill="${b}"/><g stroke="${a}" stroke-width="6" stroke-linecap="round"><path d="M22-44L17-56M42-44L47-56"/></g><rect x="12" y="-46" width="40" height="30" rx="15" fill="${a}"/><circle cx="32" cy="-31" r="7" fill="${b}"/><path d="M2 14V26" stroke="${a}" stroke-width="7" stroke-linecap="round"/><rect x="-26" y="40" width="56" height="15" rx="6" fill="${f}"/><rect x="-5" y="30" width="14" height="14" rx="4" fill="${f}"/>`,
  create(m) {
    // Le canon est au-dessus du tapis. Sur un écran court, tout descend moins vite pour compenser.
    const lane = m.h / 2, base = lane - matOf(m, 0) - 30, slow = Math.min(1, (base - 40) / 246);
    let s, time, over;

    function wave(o, k) {
      o.wave = k; o.dir = 1;
      for (let r = 0; r < 3; r++) for (let c = 0; c < COLS; c++) o.foes.push({ x: W / 2 + (c - (COLS - 1) / 2) * GAP, y: 56 + r * 32, kind: r % 2 });
    }
    function lose(p, x, y) {
      const o = s[p];
      if (o.safe > 0) return;
      o.lives--; o.safe = 1.5;
      m.burst(p ? W - x : x, lane + (p ? -y : y), COLORS.fg[p], 18); m.sfx('hurt'); m.buzz(70);
      // Un répit : la troupe recule.
      for (const f of o.foes) if (!f.dive) f.y = Math.max(50, f.y - 46);
    }
    return {
      get state() { return s; }, // lu par le téléphone (bots.js) et les tests
      start() {
        time = 0; over = false;
        s = [0, 1].map(p => ({ p, base, x: W / 2, finger: null, foes: [], shots: [], bolts: [], load: 0.4, lives: m.isChild(p) ? 4 : 3, safe: 0, kills: 0, late: [] }));
        for (const o of s) wave(o, 0);
      },
      down(p, pt) { s[p].finger = pt.id; s[p].x = clamp(m.toSide(p, pt).x, SHIP, W - SHIP); },
      move(p, pt) { if (s[p].finger === pt.id) s[p].x = clamp(m.toSide(p, pt).x, SHIP, W - SHIP); },
      update(dt) {
        time += dt;
        if (over) return;
        for (const o of s) {
          const kid = m.isChild(o.p), rush = 1 + o.wave * 0.25 + time * 0.012;
          o.safe -= dt;
          if ((o.load -= dt) <= 0) { o.load = kid ? 0.3 : 0.36; o.shots.push({ x: o.x, y: base - 16 }); }
          // La troupe va de côté, puis descend d'un cran au bord.
          const troop = o.foes.filter(f => !f.dive), v = (kid ? 31 : 40) * rush * (1 + (18 - troop.length) * 0.045) * o.dir * dt;
          if (troop.some(f => f.x + v < 18 || f.x + v > W - 18)) { o.dir = -o.dir; for (const f of troop) f.y += DROP * slow; } else for (const f of troop) f.x += v;
          for (const f of o.foes) if (f.dive) { f.y += (kid ? 52 : 78) * slow * dt; f.x = clamp(f.x0 + Math.sin(f.y / 26) * 34, 16, W - 16); }
          for (const k of o.shots) k.y -= 430 * dt;
          for (const k of o.bolts) k.y += 170 * slow * dt;
          if (troop.length && Math.random() < (kid ? 0.28 : 0.6) * dt) { const f = troop[Math.floor(Math.random() * troop.length)]; o.bolts.push({ x: f.x, y: f.y + 12 }); }
          for (const k of o.shots) {
            const f = o.foes.find(q => !q.gone && Math.abs(q.x - k.x) < 16 && Math.abs(q.y - k.y) < 13);
            if (!f) continue;
            f.gone = true; k.y = -9;
            m.sfx('crumb'); m.burst(o.p ? W - f.x : f.x, lane + (o.p ? -f.y : f.y), COLORS.accent, 7, 130);
            if (!f.dive && ++o.kills % SEND === 0) s[1 - o.p].late.push(f.kind);
          }
          for (const f of o.foes) if (!f.gone && f.y > base - 14) { f.gone = true; lose(o.p, f.x, base); }
          for (const k of o.bolts) if (Math.abs(k.x - o.x) < SHIP - 2 && Math.abs(k.y - base) < 11) { k.y = lane + 99; lose(o.p, o.x, base); }
          o.foes = o.foes.filter(f => !f.gone);
          o.shots = o.shots.filter(k => k.y > 34); o.bolts = o.bolts.filter(k => k.y < base + 26);
        }
        for (const o of s) {
          for (const kind of o.late) o.foes.push({ dive: true, kind, y: 40, x: 0, x0: 40 + Math.random() * (W - 80) });
          o.late = [];
          if (!o.foes.some(f => !f.dive)) { wave(o, o.wave + 1); m.sfx('clear'); }
        }
        const dead = [0, 1].filter(p => s[p].lives <= 0);
        if (dead.length) { over = true; m.win(dead.length > 1 ? null : 1 - dead[0], 'Gagné !'); }
      },
      draw(g) {
        for (const o of s) m.side(o.p, () => {
          const ink = COLORS.fg[o.p];
          rounded(g, 0, base + 20, W, 3, 1, COLORS.board2);
          for (const f of o.foes) alien(g, f.x, f.y, f.kind, f.dive ? COLORS.accent : ink, COLORS.bg[0], time);
          for (const k of o.shots) rounded(g, k.x - 2, k.y - 7, 4, 13, 2, ink);
          for (const k of o.bolts) rounded(g, k.x - 3, k.y - 6, 6, 12, 3, COLORS.accent);
          if (o.lives > 0 && (o.safe <= 0 || Math.floor(o.safe * 8) % 2)) {
            rounded(g, o.x - 4, base - 17, 8, 14, 3, ink); rounded(g, o.x - SHIP, base - 7, SHIP * 2, 15, 6, ink);
          }
          for (let i = 0; i < o.lives; i++) disc(g, 56 + i * 20, 22, 7, ink);
        });
        for (const o of s) drawMat(g, m, o.p, o.x);
      },
    };
  },
};
