// Matière des dessins : relief de pâte à modeler, lavis d'aquarelle ou ciel étoilé.
import { style, matter } from './theme.js';

let sky = null; // fond préparé une seule fois par taille

function paint(w, h) {
  const k = 2, c = document.createElement('canvas');
  c.width = w * k; c.height = h * k;
  const g = c.getContext('2d');
  g.scale(k, k);
  const rnd = (a, b) => a + Math.random() * (b - a);
  if (matter === 'stars') {
    for (let i = 0; i < 90; i++) {
      const top = i < 60;
      g.fillStyle = top ? '#ffffff' : style.accent;
      g.globalAlpha = top ? rnd(0.15, 0.6) : 0.12;
      g.beginPath(); g.arc(rnd(0, w), top ? rnd(0, h / 2) : rnd(h / 2, h), top ? rnd(0.6, 1.8) : rnd(1, 3), 0, 7); g.fill();
    }
  } else if (matter === 'dots') {
    // Quelques gommettes, seulement sur les bords.
    const tones = [...style.fg, style.accent];
    for (let i = 0; i < 26; i++) {
      g.globalAlpha = 0.13; g.fillStyle = tones[i % 3];
      const edge = i % 2 ? rnd(-4, 26) : rnd(w - 26, w + 4);
      g.beginPath(); g.arc(edge, (i / 26) * h + rnd(-9, 9), rnd(5, 12), 0, 7); g.fill();
    }
  } else {
    // Lavis d'aquarelle : des taches irrégulières superposées, chacune dans sa moitié.
    for (const p of [0, 1]) {
      g.save();
      g.beginPath(); g.rect(0, p ? 0 : h / 2, w, h / 2); g.clip();
      for (let i = 0; i < 9; i++) {
        const x = rnd(0, w), y = (p ? 0 : h / 2) + rnd(0, h / 2), r = rnd(70, 170), n = 40;
        const f = [rnd(0, 6), rnd(0, 6), rnd(0, 6)];
        g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,.05)' : p ? 'rgba(16,52,80,.045)' : 'rgba(238,160,100,.05)';
        for (let k = 0; k < 5; k++) {
          g.beginPath();
          for (let j = 0; j < n; j++) {
            const t = (j / n) * Math.PI * 2, d = (r - k * 9) * (1 + 0.16 * Math.sin(3 * t + f[0]) + 0.1 * Math.sin(5 * t + f[1] + k * 0.5) + 0.05 * Math.sin(11 * t + f[2] + k));
            g.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d);
          }
          g.fill();
        }
      }
      g.restore();
    }
  }
  return { c, w, h };
}
export function backdrop(g, w, h) {
  if (!['stars', 'wash', 'dots'].includes(matter)) return;
  if (sky?.h !== h) sky = paint(w, h);
  g.drawImage(sky.c, 0, 0, w, h);
}

/** Ombre et lumière sur la forme qui vient d'être tracée. */
export function shade(g, x, y, w, h) {
  if (matter === 'snow' && Math.min(w, h) >= 9) {
    // Ombre douce sous la forme, repeinte par-dessus.
    g.save();
    g.shadowColor = 'rgba(70,80,110,.38)'; g.shadowBlur = 9; g.shadowOffsetY = 5;
    g.fill();
    g.restore();
  }
  if (matter !== 'clay' || Math.min(w, h) < 9) return;
  const e = Math.min(w, h, 40) * 0.28, q = g.createLinearGradient(0, y, 0, y + h), s = Math.min(0.5, e / h);
  q.addColorStop(0, 'rgba(255,255,255,.38)'); q.addColorStop(s, 'rgba(255,255,255,0)');
  q.addColorStop(1 - s, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.3)');
  g.fillStyle = q; g.fill();
}
