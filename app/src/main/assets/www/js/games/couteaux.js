import { W, COLORS, disc, rounded } from '../engine.js';

const R = 78, FLY = 1700, LEN = 58;
export const gapOf = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);

const knifeIcon = (f, a) => `<g transform="rotate(${a})"><path d="M-5-34V-44H5V-34L0-22z" fill="${f}"/><rect x="-6" y="-60" width="12" height="18" rx="4" fill="${f}"/></g>`;

export default {
  id: 'couteaux', name: 'Lancer de couteaux', target: 3,
  rules: 'Touche ta moitié pour lancer. Plante tous tes couteaux sans toucher ceux déjà plantés. 3 manches gagnantes.',
  childHelp: 'Enfant : 6 couteaux à planter au lieu de 8, et ils passent plus facilement.',
  icon: (f, b, a) => `<circle r="31" fill="${a}"/><circle r="17" fill="${b}"/><circle r="7" fill="${a}"/>${[20, 95, 160, 235, 305].map(x => knifeIcon(f, x)).join('')}`,
  create(m) {
    const cx = W / 2, cy = m.h / 2, reach = cy - 74; // distance de la cible au couteau en attente
    let angle, spin, turnT, stuck, left, fly, cool, lost;

    function land(p) {
      const a = (p ? -Math.PI / 2 : Math.PI / 2) - angle;
      if (stuck.some(k => gapOf(k.a, a) < (m.isChild(p) ? 0.13 : 0.19))) {
        lost.push({ x: 0, y: R + 20, vx: (Math.random() - 0.5) * 400, vy: 380, r: 0, p, t: 0.7 });
        cool[p] = m.isChild(p) ? 0.35 : 0.7;
        m.sfx('hurt'); m.buzz(60);
        return;
      }
      stuck.push({ a, p });
      left[p]--;
      m.sfx('hit'); m.buzz(20);
      if (!left[p]) m.win(p, 'Tout planté !');
    }
    function knife(g, p, y) { // pointe vers le centre, le long de y
      const c = COLORS.fg[p];
      g.lineJoin = 'round'; g.strokeStyle = COLORS.grey; g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, y); g.lineTo(6, y + 12); g.lineTo(6, y + 32); g.lineTo(-6, y + 32); g.lineTo(-6, y + 12); g.closePath();
      g.roundRect(-7, y + 32, 14, LEN - 32, 5);
      g.stroke();
      g.fillStyle = c; g.fill();
      rounded(g, -9, y + 30, 18, 4, 2, COLORS.accent);
    }

    return {
      get state() { return { angle, spin, stuck, ready: [0, 1].map(p => fly[p] === null && cool[p] <= 0), flight: (reach - R + 14) / FLY }; }, // lu par le téléphone (bots.js) et les tests
      start() {
        angle = 0; spin = 1.7; turnT = 2; stuck = []; lost = []; fly = [null, null]; cool = [0, 0];
        left = [0, 1].map(p => (m.isChild(p) ? 6 : 8));
      },
      down(p) { if (fly[p] === null && cool[p] <= 0) { fly[p] = reach; m.sfx('dash'); } },
      update(dt) {
        // La cible change de vitesse et de sens.
        if ((turnT -= dt) <= 0) {
          turnT = 1.2 + Math.random() * 2;
          spin = (1.3 + Math.random() * 1.7) * (Math.random() < 0.45 ? -Math.sign(spin) : Math.sign(spin));
        }
        angle += spin * dt;
        for (const p of [0, 1]) {
          cool[p] -= dt;
          if (fly[p] === null) continue;
          fly[p] -= FLY * dt;
          if (fly[p] <= R - 14) { fly[p] = null; cool[p] = 0.12; land(p); }
        }
        for (const k of lost) { k.x += k.vx * dt; k.y += k.vy * dt; k.r += 14 * dt; k.t -= dt; }
        lost = lost.filter(k => k.t > 0);
      },
      draw(g) {
        for (const k of stuck) {
          g.save();
          g.translate(cx, cy); g.rotate(angle + k.a - Math.PI / 2);
          knife(g, k.p, R - 14);
          g.restore();
        }
        g.save();
        g.translate(cx, cy); g.rotate(angle);
        disc(g, 0, 0, R, COLORS.accent); disc(g, 0, 0, R * 0.7, COLORS.deep); disc(g, 0, 0, R * 0.42, COLORS.accent);
        rounded(g, -R * 0.2, -3, R * 0.4, 6, 3, COLORS.deep); rounded(g, -3, -R * 0.2, 6, R * 0.4, 3, COLORS.deep);
        g.restore();
        for (const p of [0, 1]) m.side(p, () => {
          g.save();
          g.translate(cx, 0);
          if (left[p] > 0) knife(g, p, fly[p] ?? reach);
          g.restore();
          for (let i = 0; i < left[p]; i++) rounded(g, 20, m.h / 2 - 30 - i * 17, 30, 9, 4, COLORS.fg[p]);
          for (const k of lost) if (k.p === p) {
            g.save(); g.translate(cx + k.x, k.y); g.rotate(k.r); knife(g, p, -LEN / 2); g.restore();
          }
        });
      },
    };
  },
};
