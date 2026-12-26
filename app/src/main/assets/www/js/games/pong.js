import { W, COLORS, clamp, rounded, disc, drawMat, matOf } from '../engine.js';

const R = 11, PH = 16, GAP = 34, MAX = 780;

export default {
  id: 'pong', name: 'Ping-pong', target: 5, holdOnStart: true,
  rules: 'Glisse le doigt sur ton tapis pour renvoyer la balle. 5 points gagnants.',
  childHelp: 'Enfant : grande raquette, et la balle arrive moins vite.',
  icon: (f, b, a) => `<g transform="rotate(38) translate(-4 0)"><circle cy="-14" r="35" fill="${a}"/><path d="M-26 9.5A35 35 0 0 0 26 9.5z" fill="${f}"/><rect x="-8" y="10" width="16" height="42" rx="6" fill="${f}"/></g><circle cx="-38" cy="-34" r="10.5" fill="${f}"/>`,
  create(m) {
    const half = [0, 1].map(p => (m.isChild(p) ? 68 : 42));
    // La raquette se tient au-dessus du tapis ; celle du téléphone, sans tapis, est plus près du bord.
    const mat = [matOf(m, 0), matOf(m, 1)], edge = mat.map(k => (k ? k + GAP : 74)), py = [m.h - edge[0], edge[1]];
    let x, ball, speed, wait, toward = Math.random() < 0.5 ? 0 : 1;
    const finger = [null, null];
    const follow = (p, pt) => { x[p] = clamp(pt.x, half[p], W - half[p]); };
    return {
      get state() { return { x, ball, py }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        x = [W / 2, W / 2];
        speed = 330; wait = 0.4;
        const a = (Math.random() - 0.5) * 0.9;
        ball = { x: W / 2, y: m.h / 2, dx: Math.sin(a), dy: Math.cos(a) * (toward ? -1 : 1) };
      },
      // Le dernier doigt posé dirige ; une paume qui traîne ne gêne pas.
      down(p, pt) { finger[p] = pt.id; follow(p, pt); },
      move(p, pt) { if (finger[p] === pt.id) follow(p, pt); },
      update(dt) {
        if ((wait -= dt) > 0) return;
        const p = ball.dy > 0 ? 0 : 1;
        const v = speed * (m.isChild(p) ? 0.68 : 1) * dt;
        const before = ball.y;
        ball.x += ball.dx * v; ball.y += ball.dy * v;
        if (ball.x < R || ball.x > W - R) {
          ball.x = clamp(ball.x, R, W - R);
          ball.dx = -ball.dx;
          m.sfx('wall');
        }
        const line = py[p] + (p ? 1 : -1) * (PH / 2 + R);
        const crossed = p ? before >= line && ball.y < line : before <= line && ball.y > line;
        if (crossed && Math.abs(ball.x - x[p]) <= half[p] + R) {
          const a = clamp((ball.x - x[p]) / half[p], -1, 1) * 0.95;
          ball.y = line;
          ball.dx = Math.sin(a);
          ball.dy = Math.cos(a) * (p ? 1 : -1);
          speed = Math.min(speed * 1.06, MAX);
          m.sfx('hit');
          m.burst(ball.x, ball.y, COLORS.accent, 6, 120);
        }
        if (ball.y > m.h - mat[0] + R || ball.y < mat[1] - R) { toward = p; m.win(1 - p); }
      },
      draw(g) {
        for (const p of [0, 1]) rounded(g, x[p] - half[p], py[p] - PH / 2, half[p] * 2, PH, 8, COLORS.fg[p]);
        disc(g, ball.x, ball.y, R, COLORS.accent);
        for (const p of [0, 1]) drawMat(g, m, p, p ? W - x[p] : x[p]); // la balle perdue passe dessous
      },
    };
  },
};
