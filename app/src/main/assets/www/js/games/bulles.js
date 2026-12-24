import { W, COLORS, disc, rounded } from '../engine.js';
import { COLS, R, ROW, Sheet } from './bulles-logic.js';

const X = (W - COLS * 2 * R) / 2, TOP = 8, FLY = 950, COST = 8;

/** Bulle avec un signe par couleur, pour les distinguer sans les couleurs. */
function bubble(g, x, y, r, k) {
  disc(g, x, y, r, COLORS.tones[k]);
  const c = COLORS.bg[0], u = r / R;
  if (k === 0) disc(g, x, y, 5 * u, c);
  if (k === 1) rounded(g, x - 7 * u, y - 2 * u, 14 * u, 4 * u, 2 * u, c);
  if (k === 2) { rounded(g, x - 6 * u, y - 2 * u, 12 * u, 4 * u, 2 * u, c); rounded(g, x - 2 * u, y - 6 * u, 4 * u, 12 * u, 2 * u, c); }
  if (k === 3) { g.strokeStyle = c; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y, 6 * u, 0, 7); g.stroke(); }
  if (k === 4) { disc(g, x - 5 * u, y, 2.6 * u, c); disc(g, x + 5 * u, y, 2.6 * u, c); }
}

export default {
  id: 'bulles', name: 'Bulles', target: 2, holdOnStart: true,
  rules: 'Vise avec le doigt et lâche pour tirer. Groupe 3 bulles pareilles. Les gros coups font descendre l’autre. 2 manches gagnantes.',
  childHelp: 'Enfant : 4 couleurs au lieu de 5, une visée plus longue, et l’autre t’envoie deux fois moins de bulles.',
  icon: (f, b, a) => `<circle cx="-36" cy="-36" r="17" fill="${f}"/><circle cx="0" cy="-36" r="17" fill="${a}"/><circle cx="36" cy="-36" r="17" fill="${f}"/><circle cx="-18" cy="-5" r="17" fill="${f}"/><circle cx="18" cy="-5" r="17" fill="${a}"/><g fill="${b}"><circle cx="-41" cy="-41" r="4.5"/><circle cx="-5" cy="-41" r="4.5"/><circle cx="31" cy="-41" r="4.5"/><circle cx="-23" cy="-10" r="4.5"/><circle cx="13" cy="-10" r="4.5"/></g><path d="M3 34L10 20" stroke="${a}" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 10"/><circle cx="0" cy="46" r="14" fill="${a}"/>`,
  create(m) {
    const lane = m.h / 2, gun = { x: W / 2, y: lane - 34 };
    const rows = Math.floor((gun.y - 40 - TOP - 2 * R) / ROW) + 1;
    let s, over;
    const pace = p => (m.isChild(p) ? 14 : 9);

    /** Direction du tir : vers le doigt, jamais à plat. */
    function angle(o) {
      const a = Math.atan2(gun.y - o.aim.y, o.aim.x - gun.x);
      return o.aim.y > gun.y - 12 ? Math.PI / 2 : Math.max(0.2, Math.min(Math.PI - 0.2, a));
    }
    /** Avance une bulle ; renvoie true quand elle touche. */
    function glide(o, k, d) {
      k.x += k.dx * d; k.y += k.dy * d;
      if (k.x < X + R) { k.x = 2 * (X + R) - k.x; k.dx = -k.dx; }
      if (k.x > W - X - R) { k.x = 2 * (W - X - R) - k.x; k.dx = -k.dx; }
      return o.sheet.touches(k.x - X, k.y - TOP);
    }
    const shot = o => { const a = angle(o); return { x: gun.x, y: gun.y, dx: Math.cos(a), dy: -Math.sin(a) }; };
    function land(o, k) {
      o.fly = null;
      const hit = o.sheet.place(...o.sheet.slot(k.x - X, k.y - TOP), k.color);
      m.sfx(hit.length ? 'clear' : 'drop');
      if (!hit.length) return;
      m.buzz(20);
      for (const q of hit) m.burst(o.p ? W - X - q.x : X + q.x, lane + (o.p ? -1 : 1) * (TOP + q.y), COLORS.tones[q.color], 5, 120);
      const e = s[1 - o.p];
      e.due += (hit.length - 3 + (o.sheet.grid.length ? 0 : COST)) * (m.isChild(e.p) ? 0.5 : 1);
    }
    return {
      get state() { return { s, gun, x: X, top: TOP }; }, // lu par les tests
      start() {
        over = false;
        s = [0, 1].map(p => {
          const sheet = new Sheet(rows, m.isChild(p) ? 4 : 5, Math.random, 3);
          return { p, sheet, now: sheet.pick(), next: sheet.pick(), fly: null, wait: 0, aim: null, due: 0, clock: pace(p) };
        });
      },
      down(p, pt) { s[p].aim = { ...m.toSide(p, pt), id: pt.id }; },
      move(p, pt) { if (s[p].aim?.id === pt.id) s[p].aim = { ...m.toSide(p, pt), id: pt.id }; },
      up(p, pt) {
        const o = s[p];
        if (o.aim?.id !== pt.id) return;
        if (m.phase === 'play' && !m.paused && !over && !o.fly && o.wait <= 0) {
          o.fly = { ...shot(o), color: o.now };
          o.now = o.next; o.next = o.sheet.pick(); o.wait = 0.22;
          m.sfx('dash');
        }
        o.aim = null;
      },
      update(dt) {
        if (over) return;
        for (const o of s) {
          o.wait -= dt;
          for (let i = 0; i < 2 && o.fly; i++) if (glide(o, o.fly, (FLY * dt) / 2)) land(o, o.fly);
          if ((o.clock -= dt) <= 0) { o.clock = pace(o.p); o.due += COST; }
          if (o.due >= COST && !o.fly) {
            o.due -= COST;
            o.sheet.push();
            m.sfx('wall');
          }
        }
        const dead = [0, 1].filter(p => s[p].sheet.full);
        if (dead.length) { over = true; m.sfx('hurt'); m.win(dead.length > 1 ? null : 1 - dead[0], 'Gagné !'); }
      },
      draw(g) {
        for (const o of s) m.side(o.p, () => {
          const ink = COLORS.fg[o.p], limit = TOP + 2 * R + (rows - 1) * ROW + 3;
          rounded(g, X - 5, 2, W - 2 * X + 10, limit + 2, 12, COLORS.board);
          rounded(g, X - 5, limit, W - 2 * X + 10, 4, 2, o.sheet.grid.length >= rows - 1 ? COLORS.accent : COLORS.board2);
          o.sheet.grid.forEach((row, r) => row.forEach((k, c) => { if (k >= 0) { const q = o.sheet.at(c, r); bubble(g, X + q.x, TOP + q.y, R - 0.8, k); } }));
          if (o.aim) {
            const k = shot(o), far = m.isChild(o.p) ? 60 : 13;
            for (let i = 0; i < far; i++) { if (glide(o, k, 14)) break; disc(g, k.x, k.y, 2.6, ink); }
          }
          // Ce que l'autre envoie : la barre pleine fait descendre une ligne.
          rounded(g, 58, gun.y - 5, 74, 10, 5, COLORS.board2);
          if (o.due > 0) rounded(g, 58, gun.y - 5, Math.max(10, 74 * Math.min(1, o.due / COST)), 10, 5, COLORS.accent);
          bubble(g, gun.x, gun.y, R, o.now);
          bubble(g, gun.x + 62, gun.y + 4, R * 0.62, o.next);
          if (o.fly) bubble(g, o.fly.x, o.fly.y, R - 0.8, o.fly.color);
        });
      },
    };
  },
};
