import { W, COLORS, ballAt, drawMat, matOf, rounded } from '../engine.js';
import { BH, BW, PADDLE, R, Voyage } from './voyage-logic.js';
import { PER_WORLD, WORLDS, mapOf, starsFor } from './voyage-maps.js';
import { DECORS, backdrop, badge, brick, drift, heart, inkOf, stamp } from './voyage-decor.js';

const bar = (g, x, y, w, h, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); };

export default {
  id: 'voyage', name: 'Voyage en briques', target: 1, holdOnStart: true,
  alone: true, // un seul joueur, tout l'écran, ses propres niveaux (page-voyage.js)
  rules: 'Glisse le doigt sur ton tapis, et lève-le pour lancer la balle. Casse toutes les briques et attrape les bonus.',
  childHelp: 'Enfant : grande raquette, balle plus lente, 5 vies au lieu de 3, et aucun bonus piégé.',
  icon: (f, b, a) => `${[[-19, -50, a], [-38, -30, f], [0, -30, a], [-57, -10, a], [-19, -10, f], [19, -10, a]].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="36" height="17" rx="5" fill="${c}"/>`).join('')}<path d="M42-56l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="${a}"/><circle cx="22" cy="24" r="8" fill="${a}"/><path d="M16 31L6 42" stroke="${f}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 7"/><rect x="-34" y="44" width="54" height="13" rx="6.5" fill="${f}"/>`,
  create(m) {
    const n = m.stage ?? 0, world = Math.floor(n / PER_WORLD), id = WORLDS[world].id, look = DECORS[id];
    const floor = m.h - matOf(m, 0) - 32, top = 62 + Math.min(40, (m.h - 640) * 0.16);
    const stamps = new Map();
    let s, time = 0, shake = 0, finger = null, done, back, seenAt;

    const picture = q => {
      const key = `${q.k}${q.tone}${q.hp}`;
      if (!stamps.has(key)) stamps.set(key, stamp(m.scale * m.dpr, g => brick(g, id, q)));
      return stamps.get(key);
    };
    return {
      get state() { return s; }, // lu par les tests
      start() { s = new Voyage(mapOf(n), { w: W, top, floor, kid: m.isChild(0), world, rnd: Math.random }); done = false; },
      down(p, pt) { finger = pt.id; s.move(pt.x); },
      move(p, pt) { if (finger === pt.id) s.move(pt.x); },
      up(p, pt) { if (finger === pt.id) { finger = null; if (m.phase === 'play' && !m.paused) s.release(); } },
      update(dt) {
        time += dt; shake = Math.max(0, shake - dt);
        if (done) return;
        for (const e of s.tick(dt)) {
          if (e.type === 'break') { m.sfx('crumb'); m.burst(e.x, e.y, look.tones[e.tone], 7, 150); }
          if (e.type === 'crack' || e.type === 'clang') m.sfx('wall');
          if (e.type === 'pad' || e.type === 'net') m.sfx('hit');
          if (e.type === 'wall') m.sfx('wall');
          if (e.type === 'blast') { m.sfx('bump'); m.buzz(30); m.burst(e.x, e.y, '#ffb03a', 16, 260); shake = 0.2; }
          if (e.type === 'open') m.sfx('go');
          if (e.type === 'gift') { m.sfx('clear'); m.buzz(20); m.burst(e.x, e.y, '#ffffff', 12, 170); }
          if (e.type === 'lost') { m.sfx('hurt'); m.buzz(90); }
        }
        if (s.state === 'play') return;
        done = true;
        const won = s.state === 'won';
        m.report = { won, stars: won ? starsFor(s.lost) : 0, points: s.n + (won ? s.lives * 100 : 0) };
        m.win(won ? 0 : null, won ? 'Niveau réussi !' : 'Plus de balles !');
      },
      draw(g) {
        // Le décor ne change pas : il est gardé en image, à la taille de l'écran et selon le mode.
        const key = `${m.scale * m.dpr}${COLORS.board}`, ink = inkOf(id, COLORS.night);
        if (seenAt !== key) { seenAt = key; stamps.clear(); back = stamp(m.scale * m.dpr, q => backdrop(q, id, m.h, COLORS.night), W, m.h); }
        g.drawImage(back, 0, 0, W, m.h);
        drift(g, id, m.h, time);
        rounded(g, 0, 46, W, 3, 1, 'rgba(255,255,255,.35)');
        m.text(String(s.n), W / 2, 25, 26, ink);
        m.text(`${world + 1}-${(n % PER_WORLD) + 1}`, 74, 25, 20, ink);
        for (let i = 0; i < s.lives; i++) { heart(g, W - 18 - i * 19, 26, 1.05, 'rgba(0,0,0,.25)'); heart(g, W - 18 - i * 19, 25, 0.9, '#ff5f7e'); }
        g.save();
        if (shake > 0) g.translate(Math.sin(time * 90) * shake * 14, Math.cos(time * 70) * shake * 9);
        for (const q of s.bricks) {
          if (q.alive && q.seen) g.drawImage(picture(q), q.x + 1.5, q.y + 1.5, BW, BH);
          else if (q.alive) { g.globalAlpha = 0.09 + 0.05 * Math.sin(time * 2 + q.c); rounded(g, q.x + 1.5, q.y + 1.5, BW - 3, BH - 3, 5, ink); g.globalAlpha = 1; }
          else if (q.k === 'r') { g.globalAlpha = 0.5; rounded(g, q.x + 6, q.y + BH - 6, (BW - 12) * Math.max(0, 1 - q.t / 7), 3, 1.5, '#3fae7a'); g.globalAlpha = 1; }
        }
        g.restore();
        for (const k of s.gifts) badge(g, k.kind, k.x, k.y);
        for (const k of s.shots) rounded(g, k.x - 2, k.y - 8, 4, 15, 2, '#ff4d63');
        if (s.net) { g.strokeStyle = '#ffffff'; g.lineWidth = 3.5; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(4, floor + 21); g.lineTo(W - 4, floor + 21); g.stroke(); g.setLineDash([]); }
        const a = s.half, on = s.on;
        // Le bord blanc fait partie de la raquette : la balle rebondit exactement dessus.
        rounded(g, s.x - a, floor - PADDLE / 2, a * 2, PADDLE, 7, s.glow > 0 ? '#ffe27a' : '#ffffff');
        bar(g, s.x - a + 2, floor - PADDLE / 2 + 2, a * 2 - 4, PADDLE - 4, on.sticky > 0 ? '#b5569f' : COLORS.fg[0]);
        if (on.laser > 0) for (const x of [s.x - a + 1, s.x + a - 9]) rounded(g, x, floor - PADDLE / 2 - 7, 8, 12, 3, '#d9384f');
        // Bonus en cours : une barre qui se vide sur la raquette.
        const last = Math.max(0, ...Object.values(on));
        if (last > 0) rounded(g, s.x - (a - 8) * Math.min(1, last / 14), floor - 1.5, (a - 8) * 2 * Math.min(1, last / 14), 3, 1.5, 'rgba(255,255,255,.75)');
        for (const b of s.balls) ballAt(g, b.x, b.y, R, on.fire > 0 ? '#ff7a2e' : 'rgba(20,24,50,.6)', on.fire > 0 ? '#ffe27a' : look.ball);
        if (s.balls.some(b => b.held !== null) && m.phase === 'play') {
          rounded(g, 70, floor - 72, W - 140, 38, 19, 'rgba(20,24,50,.55)');
          m.text('Lève le doigt pour lancer', W / 2, floor - 53, 18, '#ffffff');
        }
        drawMat(g, m, 0, s.x);
      },
    };
  },
};
