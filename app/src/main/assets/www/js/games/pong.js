import { W, COLORS, clamp, rounded, disc } from '../engine.js';
import { icon } from './icon.js';

const R = 11, PH = 16, EDGE = 74, MAX = 780;

export default {
  id: 'pong', name: 'Ping-pong', target: 5, holdOnStart: true,
  rules: 'Glisse le doigt pour renvoyer la balle. 5 points gagnants.',
  childHelp: 'Enfant : grande raquette, et la balle arrive moins vite.',
  icon: icon('<path stroke="#fff" stroke-width="3" stroke-dasharray="8 7" d="M0 55h160"/><rect x="40" y="16" width="46" height="10" rx="5" fill="#fff"/><rect x="78" y="84" width="46" height="10" rx="5" fill="#fff"/><circle cx="94" cy="50" r="9" fill="#ffd23f"/>'),
  create(m) {
    const half = [0, 1].map(p => (m.isChild(p) ? 68 : 42));
    const py = [m.h - EDGE, EDGE];
    let x, ball, speed, wait, toward = Math.random() < 0.5 ? 0 : 1;
    const follow = (p, pt) => { x[p] = clamp(pt.x, half[p], W - half[p]); };
    return {
      start() {
        x = [W / 2, W / 2];
        speed = 330; wait = 0.4;
        const a = (Math.random() - 0.5) * 0.9;
        ball = { x: W / 2, y: m.h / 2, dx: Math.sin(a), dy: Math.cos(a) * (toward ? -1 : 1) };
      },
      down: follow, move: follow,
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
          m.burst(ball.x, ball.y, '#fff', 6, 120);
        }
        if (ball.y > m.h + R || ball.y < -R) { toward = p; m.win(1 - p); }
      },
      draw(g) {
        g.strokeStyle = '#ffffff99'; g.lineWidth = 4; g.setLineDash([14, 12]);
        g.beginPath(); g.moveTo(44, m.h / 2); g.lineTo(W - 44, m.h / 2); g.stroke();
        g.setLineDash([]);
        for (const p of [0, 1]) {
          rounded(g, x[p] - half[p], py[p] - PH / 2 + 4, half[p] * 2, PH, 8, COLORS.dark[p]);
          rounded(g, x[p] - half[p], py[p] - PH / 2, half[p] * 2, PH, 8, '#fff');
        }
        disc(g, ball.x, ball.y, R, COLORS.yellow);
      },
    };
  },
};
