import { W, COLORS, clamp, disc, rounded } from '../engine.js';

const RX = 15, RY = 14, FALL = 560, LIFT = 235, SIDE = 95, VX = 190, VY = 330, CALM = 14;

/** Chevalier sur son oiseau, tourné vers la droite. */
function rider(g, ink, paper, wing, dir) {
  g.scale(dir, 1);
  g.strokeStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 3; g.beginPath(); g.moveTo(-2, 9); g.lineTo(-4, 16); g.moveTo(4, 9); g.lineTo(3, 16); g.stroke();
  g.lineWidth = 3.5; g.beginPath(); g.moveTo(-2, -12); g.lineTo(26, -10); g.stroke(); // lance
  g.fillStyle = ink;
  g.beginPath(); g.ellipse(0, 3, 14, 8.5, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(8, 2); g.lineTo(15, -8); g.lineTo(19, -3); g.lineTo(12, 7); g.fill();
  g.fillStyle = COLORS.accent; g.beginPath(); g.moveTo(17, -8); g.lineTo(25, -4); g.lineTo(17, -1); g.fill();
  disc(g, 15, -5, 4.4, ink); disc(g, 16, -6, 1.4, paper);
  rounded(g, -6, -15, 9, 13, 4, ink); disc(g, -1.5, -18, 5, ink); rounded(g, -1, -20, 5, 2.6, 1, paper); // cavalier et visière
  g.fillStyle = COLORS.accent; g.beginPath(); g.moveTo(-3, -23); g.lineTo(-12, -27); g.lineTo(-6, -19); g.fill(); // plumet
  g.save(); g.translate(-3, 1); g.rotate(wing);
  g.fillStyle = ink; g.strokeStyle = paper; g.lineWidth = 2;
  g.beginPath(); g.moveTo(5, 0); g.quadraticCurveTo(-4, -13, -20, -7); g.quadraticCurveTo(-13, 5, 5, 3); g.closePath(); g.fill(); g.stroke();
  g.restore();
}

export default {
  id: 'chevaliers', name: 'Chevaliers volants', target: 5,
  rules: 'Tape à gauche ou à droite pour battre des ailes. Touche l’autre en étant plus haut que lui. 5 points gagnants.',
  childHelp: 'Enfant : tu tombes moins vite, et tu gagnes aussi le choc à hauteur égale.',
  icon: (f, b, a) => `<g transform="translate(-4 8) scale(2.25)"><path d="M-2 9L-4 17M4 9L3 17" stroke="${f}" stroke-width="3" stroke-linecap="round"/><path d="M-2-11L25-10" stroke="${a}" stroke-width="3" stroke-linecap="round"/><ellipse cy="3" rx="14" ry="8.5" fill="${f}"/><path d="M8 2L15-8L19-3L12 7z" fill="${f}"/><circle cx="15" cy="-5" r="4.4" fill="${f}"/><circle cx="16" cy="-6" r="1.4" fill="${b}"/><path d="M18-7L25-4L18-1z" fill="${a}"/><rect x="-6" y="-15" width="9" height="13" rx="4" fill="${f}"/><circle cx="-1.5" cy="-18" r="5" fill="${f}"/><rect x="-1" y="-20" width="5" height="2.6" rx="1" fill="${b}"/><path d="M3 2Q-6-13-23-7Q-15 7 3 5z" fill="${a}"/></g>`,
  create(m) {
    // Une seule arène, montrée deux fois : chacun la voit à l'endroit dans sa moitié.
    const lane = m.h / 2, floor = lane - 16, roof = 12;
    const ledges = [[0, 0.62, 96], [W - 96, 0.62, 96], [W / 2 - 62, 0.4, 124]].map(([x, k, w]) => ({ x, y: roof + (floor - roof) * k, w }));
    let s, time, lava, over;

    const gap = (a, b) => ((b.x - a.x + W * 1.5) % W) - W / 2; // l'arène se referme sur les côtés
    return {
      get state() { return { s, floor, lava }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        time = 0; lava = floor + 8; over = false;
        s = [0, 1].map(p => ({ x: p ? 300 : 100, y: floor - RY, vx: 0, vy: 0, dir: p ? -1 : 1, wing: 0, out: false }));
      },
      down(p, pt) {
        const o = s[p], k = m.toSide(p, pt).x < W / 2 ? -1 : 1;
        if (over) return;
        o.dir = k; o.wing = 1;
        o.vy = Math.max(-VY, Math.min(o.vy, 70) - LIFT);
        o.vx = clamp(o.vx + k * SIDE, -VX, VX);
        m.sfx('flip');
      },
      update(dt) {
        if (over) return;
        time += dt;
        if (time > CALM) lava -= 9 * dt; // la lave monte pour finir la manche
        s.forEach((o, p) => {
          const was = o.y;
          o.wing = Math.max(0, o.wing - dt * 4);
          o.vy = Math.min(o.vy + FALL * (m.isChild(p) ? 0.72 : 1) * dt, VY);
          o.x = (o.x + o.vx * dt + W) % W; o.y += o.vy * dt;
          if (o.y < roof + RY) { o.y = roof + RY; o.vy = Math.abs(o.vy) * 0.4; }
          let ground = o.y >= floor - RY;
          if (ground) o.y = floor - RY;
          for (const k of ledges) {
            if (o.x < k.x - 8 || o.x > k.x + k.w + 8) continue;
            if (o.vy >= 0 && was <= k.y - RY + 0.5 && o.y >= k.y - RY) { o.y = k.y - RY; ground = true; }
            else if (o.vy < 0 && was - RY >= k.y + 8 && o.y - RY < k.y + 8) { o.y = k.y + 8 + RY; o.vy = -o.vy * 0.4; }
          }
          if (ground) { o.vy = Math.min(0, o.vy); o.vx *= Math.exp(-5 * dt); }
        });
        const [a, b] = s, dx = gap(a, b), dy = b.y - a.y;
        const lost = [0, 1].filter(p => s[p].y + RY > lava);
        if (!lost.length && Math.abs(dx) < RX * 2 && Math.abs(dy) < RY * 2) {
          const kid = m.isChild(0) === m.isChild(1) ? -1 : m.isChild(0) ? 0 : 1, even = Math.abs(dy) < 5;
          if (even && kid < 0) {
            // Même hauteur : les deux rebondissent.
            const k = Math.sign(dx) || 1;
            a.vx = -k * 170; b.vx = k * 170; a.vy = b.vy = -90;
            a.x = (a.x - k * 3 + W) % W; b.x = (b.x + k * 3) % W;
            m.sfx('bump'); m.buzz(25);
          } else lost.push(kid >= 0 && Math.abs(dy) < 12 ? 1 - kid : dy > 0 ? 1 : 0);
        }
        if (!lost.length) return;
        over = true;
        for (const p of lost) {
          s[p].out = true;
          for (const q of [0, 1]) m.burst(q ? W - s[p].x : s[p].x, lane + (q ? -1 : 1) * s[p].y, COLORS.fg[p], 18);
        }
        m.sfx('hurt'); m.buzz(70);
        m.win(lost.length > 1 ? null : 1 - lost[0], 'Touché !');
      },
      draw(g) {
        for (const p of [0, 1]) m.side(p, () => {
          g.save();
          g.beginPath(); g.rect(0, 2, W, lane - 2); g.clip();
          for (const k of ledges) rounded(g, k.x, k.y, k.w, 8, 4, COLORS.wall);
          rounded(g, 0, floor, W, 20, 0, COLORS.board2);
          s.forEach((o, q) => {
            if (o.out) return;
            for (const x of [o.x - W, o.x, o.x + W]) {
              if (x < -30 || x > W + 30) continue;
              g.save(); g.translate(x, o.y);
              rider(g, COLORS.fg[q], COLORS.bg[q], o.wing > 0.5 ? 0.9 - (o.wing - 0.5) * 3 : -0.6 + (0.5 - o.wing) * 0.6, o.dir);
              g.restore();
            }
          });
          if (lava < floor) {
            g.fillStyle = COLORS.accent;
            g.beginPath(); g.moveTo(0, lane);
            for (let x = 0; x <= W; x += 10) g.lineTo(x, lava + Math.sin(x / 22 + time * 3) * 3);
            g.lineTo(W, lane); g.fill();
          }
          g.restore();
        });
      },
    };
  },
};
