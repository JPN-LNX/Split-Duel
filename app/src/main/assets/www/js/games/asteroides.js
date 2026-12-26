import { W, COLORS, disc } from '../engine.js';
import { stick, drag } from './stick.js';

const R = 11, PUSH = 330, DRAG = 0.9, SHOT = 340, LIFE = 1.05, MAX = 4, TURN = 9;
const SIZES = [0, 13, 23, 38]; // rayon des rochers, du petit au grand

export default {
  id: 'asteroides', name: 'Astéroïdes', target: 3, holdOnStart: true,
  rules: 'Glisse le doigt pour piloter, tape pour tirer. Touche l’autre et évite les rochers. 3 manches gagnantes.',
  childHelp: 'Enfant : ton vaisseau résiste à 4 chocs au lieu de 3, et reste protégé plus longtemps après un rocher.',
  icon: (f, b, a) => `<path d="M-22 46L-2-10L18 46L-2 34z" fill="${f}"/><path d="M-8 42L-2 56L4 42z" fill="${a}"/><circle cx="-2" cy="-26" r="4.5" fill="${f}"/><path d="M20-50L42-54L58-38L54-18L36-10L18-20L12-36z" fill="${a}"/><circle cx="34" cy="-36" r="5" fill="${b}"/><path d="M-54-34L-38-42L-26-30L-32-14L-50-14z" fill="${f}"/>`,
  create(m) {
    let ships, rocks, shots, sticks, time, spawn, over;
    const wrap = (o, r) => {
      if (o.x < -r) o.x += W + 2 * r; else if (o.x > W + r) o.x -= W + 2 * r;
      if (o.y < -r) o.y += m.h + 2 * r; else if (o.y > m.h + r) o.y -= m.h + 2 * r;
    };
    function rock(x, y, size, a = Math.random() * 7) {
      const v = 34 + Math.random() * 26 + (3 - size) * 22;
      const n = 9, bumps = Array.from({ length: n }, () => 0.78 + Math.random() * 0.3);
      rocks.push({ x, y, size, vx: Math.cos(a) * v, vy: Math.sin(a) * v, turn: Math.random() * 7, spin: Math.random() * 2 - 1, bumps });
    }
    function crack(k) {
      k.gone = true;
      m.sfx('bump'); m.burst(k.x, k.y, COLORS.wall, 8, 130);
      if (k.size > 1) for (let i = 0; i < 2; i++) rock(k.x, k.y, k.size - 1);
    }
    function fire(p) {
      const o = ships[p];
      if (over || o.cool > 0 || shots.filter(s => s.p === p).length >= MAX) return;
      o.cool = 0.28;
      shots.push({ p, x: o.x + Math.cos(o.a) * 15, y: o.y + Math.sin(o.a) * 15, vx: Math.cos(o.a) * SHOT + o.vx * 0.4, vy: Math.sin(o.a) * SHOT + o.vy * 0.4, t: LIFE });
      m.sfx('dash');
    }
    function hurt(p, safe) {
      const o = ships[p];
      o.lives--; o.safe = safe;
      m.burst(o.x, o.y, COLORS.fg[p], 18); m.sfx('hurt'); m.buzz(70);
    }
    return {
      get state() { return { ships, rocks, shots }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        rocks = []; shots = []; sticks = [null, null]; time = 0; spawn = 6; over = false;
        ships = [0, 1].map(p => ({ x: W / 2, y: m.h * (p ? 0.25 : 0.75), vx: 0, vy: 0, a: p ? Math.PI / 2 : -Math.PI / 2, cool: 0, safe: 1.5, push: false, lives: m.isChild(p) ? 4 : 3 }));
        // Même départ pour les deux joueurs : les rochers vont par paires opposées.
        for (const [x, y] of [[50, m.h * 0.46], [W - 50, m.h * 0.04]]) {
          const a = Math.random() * 7;
          rock(x, y, 3, a); rock(W - x, m.h - y, 3, a + Math.PI);
        }
      },
      down(p, pt) { if (sticks[p]) fire(p); else sticks[p] = stick(pt, time); },
      move(p, pt) { if (sticks[p]?.id === pt.id) drag(sticks[p], pt, 42); },
      up(p, pt) {
        const k = sticks[p];
        if (k?.id !== pt.id) return;
        sticks[p] = null;
        if (m.phase === 'play' && !m.paused && k.far < 14 && time - k.t < 0.3) fire(p);
      },
      update(dt) {
        time += dt;
        if (over) return;
        if ((spawn -= dt) <= 0) {
          spawn = 5;
          if (rocks.length < 9) { const y = Math.random() * m.h, a = Math.random() * 7; rock(-36, y, 3, a); rock(W + 36, m.h - y, 3, a + Math.PI); }
        }
        const f = Math.exp(-DRAG * dt);
        ships.forEach((o, p) => {
          const k = sticks[p];
          o.cool -= dt; o.safe -= dt; o.push = false;
          if (k) {
            const dx = k.x - k.x0, dy = k.y - k.y0, d = Math.hypot(dx, dy);
            if (d > 9) {
              const want = Math.atan2(dy, dx), diff = Math.atan2(Math.sin(want - o.a), Math.cos(want - o.a));
              o.a += Math.max(-TURN * dt, Math.min(TURN * dt, diff));
              // Un petit mouvement tourne le vaisseau, un grand le fait avancer.
              if (d > 22) { o.vx += Math.cos(o.a) * PUSH * dt; o.vy += Math.sin(o.a) * PUSH * dt; o.push = true; }
            }
          }
          o.vx *= f; o.vy *= f; o.x += o.vx * dt; o.y += o.vy * dt;
          wrap(o, R);
        });
        for (const k of rocks) { k.x += k.vx * dt; k.y += k.vy * dt; k.turn += k.spin * dt; wrap(k, SIZES[k.size]); }
        for (const s of shots) {
          s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt;
          wrap(s, 0);
          const k = rocks.find(q => !q.gone && Math.hypot(q.x - s.x, q.y - s.y) < SIZES[q.size] + 4);
          if (k) { crack(k); s.t = 0; continue; }
          const e = 1 - s.p, o = ships[e];
          if (o.safe <= 0 && Math.hypot(o.x - s.x, o.y - s.y) < R + 5) { s.t = 0; hurt(e, 1.6); }
        }
        ships.forEach((o, p) => {
          if (o.safe > 0) return;
          const k = rocks.find(q => !q.gone && Math.hypot(q.x - o.x, q.y - o.y) < SIZES[q.size] * 0.9 + R - 2);
          if (k) { crack(k); hurt(p, m.isChild(p) ? 3 : 1.6); }
        });
        rocks = rocks.filter(k => !k.gone); shots = shots.filter(s => s.t > 0);
        const dead = [0, 1].filter(p => ships[p].lives <= 0);
        if (dead.length) { over = true; m.win(dead.length > 1 ? null : 1 - dead[0], 'Gagné !'); }
      },
      draw(g) {
        for (const k of rocks) {
          g.save();
          g.translate(k.x, k.y); g.rotate(k.turn);
          g.fillStyle = COLORS.wall; g.beginPath();
          k.bumps.forEach((q, i) => { const a = (i / k.bumps.length) * Math.PI * 2; g.lineTo(Math.cos(a) * SIZES[k.size] * q, Math.sin(a) * SIZES[k.size] * q); });
          g.closePath(); g.fill();
          g.globalAlpha = 0.35;
          disc(g, -SIZES[k.size] * 0.25, -SIZES[k.size] * 0.2, SIZES[k.size] * 0.2, COLORS.bg[0]);
          disc(g, SIZES[k.size] * 0.3, SIZES[k.size] * 0.25, SIZES[k.size] * 0.13, COLORS.bg[0]);
          g.restore();
        }
        for (const s of shots) disc(g, s.x, s.y, 4, COLORS.fg[s.p]);
        ships.forEach((o, p) => {
          if (o.lives > 0 && (o.safe <= 0 || Math.floor(o.safe * 8) % 2)) {
            g.save();
            g.translate(o.x, o.y); g.rotate(o.a);
            if (o.push) { g.fillStyle = COLORS.accent; g.beginPath(); g.moveTo(-8, -6); g.lineTo(-18 - Math.random() * 8, 0); g.lineTo(-8, 6); g.fill(); }
            g.fillStyle = COLORS.fg[p];
            g.beginPath(); g.moveTo(19, 0); g.lineTo(-13, -13); g.lineTo(-7, 0); g.lineTo(-13, 13); g.closePath(); g.fill();
            disc(g, 3, 0, 3.2, COLORS.bg[p]);
            g.restore();
          }
          m.side(p, () => { for (let i = 0; i < o.lives; i++) disc(g, 18 + i * 20, m.h / 2 - 20, 7, COLORS.fg[p]); });
          const k = sticks[p];
          if (k && k.far > 9) {
            g.globalAlpha = 0.3;
            disc(g, k.x0, k.y0, 42, COLORS.grey); disc(g, k.x, k.y, 17, COLORS.fg[p]);
            g.globalAlpha = 1;
          }
        });
      },
    };
  },
};
