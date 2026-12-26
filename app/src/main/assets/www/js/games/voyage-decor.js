// Voyage en briques : les décors des huit mondes, les briques et les bonus. Tout est dessiné ici, sans image.
import { W, clamp, seeded } from '../engine.js';
import { BH, BW } from './voyage-logic.js';

const TAU = Math.PI * 2;
const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const box = (g, x, y, w, h, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const shape = (g, color, pts) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const line = (g, color, width, ...paths) => {
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); for (const pts of paths) pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
};
/** Collines : une courbe douce de hauteur y, remplie jusqu'en bas. */
function hills(g, h, y, size, turn, color) {
  g.fillStyle = color; g.beginPath(); g.moveTo(0, h);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / 62 + turn) * size + Math.sin(x / 27 + turn * 2) * size * 0.25);
  g.lineTo(W, h); g.fill();
}
const cloud = (g, x, y, k, color) => { for (const [dx, dy, r] of [[-22, 4, 13], [0, -4, 19], [22, 3, 14]]) dot(g, x + dx * k, y + dy * k, r * k, color); box(g, x - 34 * k, y + 3 * k, 68 * k, 14 * k, 7 * k, color); };
const pine = (g, x, y, k, color) => { for (const [dy, w] of [[0, 34], [-20, 27], [-38, 19]]) shape(g, color, [[x - w * k, y + dy * k], [x + w * k, y + dy * k], [x, y + (dy - 36) * k]]); };

/** sky : dégradé du fond ; ink : textes ; tones : couleurs des briques ; drift : particules qui bougent. */
export const DECORS = {
  prairie: {
    sky: ['#aee3ff', '#e9fbe2'], ink: '#28506b', ball: '#ff6b4a', tones: ['#ff7d6b', '#ffb52e', '#4fb861', '#3d9be0', '#c76bd8'], drift: { color: '#ffffff', n: 12, r: 2.4, vy: 14, sway: 26 },
    draw(g, h) {
      dot(g, 332, h * 0.17, 60, 'rgba(255,255,255,.35)'); dot(g, 332, h * 0.17, 40, '#ffe07a');
      cloud(g, 84, h * 0.2, 1.1, '#ffffff'); cloud(g, 250, h * 0.4, 0.8, 'rgba(255,255,255,.8)');
      hills(g, h, h * 0.62, 20, 0.6, '#bfe8a4'); hills(g, h, h * 0.73, 17, 2.8, '#96d683'); hills(g, h, h * 0.84, 12, 5, '#74c26c');
      const rnd = seeded(3);
      for (let i = 0; i < 16; i++) { const x = rnd() * W, y = h * (0.8 + rnd() * 0.17); line(g, '#4c9c55', 2, [[x, y], [x, y + 9]]); dot(g, x, y, 4, ['#ffffff', '#ffd23f', '#ff9ecb'][i % 3]); dot(g, x, y, 1.6, '#f08a24'); }
    },
  },
  ocean: {
    sky: ['#52c6e8', '#0f4f8f'], ink: '#ffffff', ball: '#ffe066', tones: ['#ff8f70', '#ffd166', '#5be0c0', '#8fd3ff', '#ff9ed2'], drift: { color: 'rgba(255,255,255,.45)', n: 16, r: 4, vy: -34, sway: 10 },
    draw(g, h) {
      for (let i = 0; i < 4; i++) shape(g, 'rgba(255,255,255,.08)', [[40 + i * 95, 0], [80 + i * 95, 0], [20 + i * 105, h], [-50 + i * 105, h]]);
      const fish = (x, y, k, color, way) => { g.save(); g.translate(x, y); g.scale(k * way, k); g.fillStyle = color; g.beginPath(); g.ellipse(0, 0, 20, 11, 0, 0, TAU); g.fill(); shape(g, color, [[-16, 0], [-31, -10], [-31, 10]]); dot(g, 11, -3, 2.4, '#0f3f70'); g.restore(); };
      fish(80, h * 0.56, 1, 'rgba(255,190,110,.75)', 1); fish(305, h * 0.66, 0.8, 'rgba(255,150,180,.7)', -1); fish(150, h * 0.76, 0.6, 'rgba(190,240,255,.6)', -1);
      hills(g, h, h * 0.89, 8, 1, '#0b3d73'); hills(g, h, h * 0.94, 6, 3, '#e6cf96');
      for (const [x, k] of [[36, 1.2], [62, 0.8], [350, 1.3], [322, 0.9]]) { g.strokeStyle = '#1f9c86'; g.lineWidth = 8 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, h * 0.95); g.bezierCurveTo(x - 22, h * 0.9, x + 22, h * 0.86, x, h * (0.92 - 0.12 * k)); g.stroke(); }
    },
  },
  desert: {
    sky: ['#ffd08a', '#ffeccb'], ink: '#7a3b1d', ball: '#2f7fc4', tones: ['#d9563f', '#e98a2b', '#2f9e8f', '#a85fa8', '#c9a227'], drift: { color: 'rgba(214,140,70,.5)', n: 14, r: 1.8, vy: 6, vx: 46, sway: 6 },
    draw(g, h) {
      dot(g, 90, h * 0.25, 66, 'rgba(255,255,255,.3)'); dot(g, 90, h * 0.25, 46, '#fff3c4');
      shape(g, '#f0b46c', [[230, h * 0.72], [310, h * 0.56], [395, h * 0.72]]); shape(g, '#dc9850', [[310, h * 0.56], [395, h * 0.72], [334, h * 0.72]]);
      shape(g, '#f0b46c', [[170, h * 0.72], [218, h * 0.63], [268, h * 0.72]]); shape(g, '#dc9850', [[218, h * 0.63], [268, h * 0.72], [232, h * 0.72]]);
      hills(g, h, h * 0.71, 11, 1.4, '#f3c27d'); hills(g, h, h * 0.81, 13, 3.9, '#e6a75f'); hills(g, h, h * 0.91, 8, 0.4, '#d58f49');
      for (const [x, y, k] of [[56, 0.84, 1], [350, 0.89, 0.75]]) line(g, '#4f9a62', 13 * k, [[x, h * y], [x, h * y - 74 * k]], [[x, h * y - 28 * k], [x - 24 * k, h * y - 28 * k], [x - 24 * k, h * y - 50 * k]], [[x, h * y - 40 * k], [x + 23 * k, h * y - 40 * k], [x + 23 * k, h * y - 60 * k]]);
    },
  },
  foret: {
    sky: ['#1c3b4a', '#2f6b57'], ink: '#e9fff0', ball: '#ffe27a', tones: ['#e0794a', '#e2b04a', '#7fc46a', '#6bb6b0', '#c98bd0'], drift: { color: '#f6ff9a', n: 16, r: 2.6, vy: -9, sway: 30, blink: true },
    draw(g, h) {
      dot(g, 310, h * 0.16, 44, 'rgba(255,255,220,.14)'); dot(g, 310, h * 0.16, 28, '#fbf6cf');
      for (let i = 0; i < 9; i++) pine(g, i * 52 - 6, h * 0.76, 1.3 + (i % 3) * 0.28, '#24564e');
      for (let i = 0; i < 8; i++) pine(g, i * 58 + 14, h * 0.9, 1.35 + ((i * 2) % 3) * 0.3, '#1a4440');
      hills(g, h, h * 0.9, 6, 2, '#12332f');
      for (const [x, k] of [[70, 1], [96, 0.7], [330, 0.9]]) { box(g, x - 4 * k, h * 0.93 - 14 * k, 8 * k, 18 * k, 3, '#f4e8d0'); g.fillStyle = '#e2574c'; g.beginPath(); g.arc(x, h * 0.93 - 12 * k, 14 * k, Math.PI, 0); g.fill(); dot(g, x - 5 * k, h * 0.93 - 18 * k, 2.4 * k, '#fff'); dot(g, x + 5 * k, h * 0.93 - 17 * k, 2 * k, '#fff'); }
    },
  },
  banquise: {
    sky: ['#27477f', '#a9dcf2'], ink: '#ffffff', ball: '#ff8a5c', tones: ['#6fc3f0', '#ffffff', '#9aa8f0', '#74e0d4', '#f2a9c9'], drift: { color: '#ffffff', n: 24, r: 2.4, vy: 30, sway: 16 },
    draw(g, h) {
      for (const [y, c] of [[0.2, 'rgba(110,240,190,.22)'], [0.25, 'rgba(150,170,255,.2)']]) { g.strokeStyle = c; g.lineWidth = 46; g.beginPath(); g.moveTo(-30, h * y); g.bezierCurveTo(120, h * (y - 0.12), 240, h * (y + 0.12), 440, h * (y - 0.08)); g.stroke(); }
      for (const [a, b, c, y] of [[-30, 90, 200, 0.5], [130, 260, 380, 0.45], [290, 380, 480, 0.55]]) { shape(g, '#6d9fd0', [[a, h * 0.78], [b, h * y], [c, h * 0.78]]); shape(g, '#eaf7ff', [[b, h * y], [b - 25, h * (y + 0.065)], [b - 8, h * (y + 0.05)], [b + 6, h * (y + 0.07)], [b + 25, h * (y + 0.065)]]); }
      hills(g, h, h * 0.76, 9, 2, '#d8f0fb'); hills(g, h, h * 0.87, 8, 4, '#ffffff');
      const x = 70, y = h * 0.86; // manchot
      g.fillStyle = '#25304f'; g.beginPath(); g.ellipse(x, y - 20, 14, 23, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y - 15, 9, 16, 0, 0, TAU); g.fill();
      dot(g, x - 4, y - 32, 1.8, '#25304f'); dot(g, x + 4, y - 32, 1.8, '#25304f'); shape(g, '#ff9f43', [[x - 4, y - 28], [x + 4, y - 28], [x, y - 23]]);
    },
  },
  ville: {
    sky: ['#2b2a5e', '#e2799a'], ink: '#ffffff', ball: '#7dfcff', tones: ['#ff6f91', '#ffc75f', '#58d6c9', '#8f9bff', '#f9f871'], drift: { color: '#ffffff', n: 14, r: 1.4, vy: 0, sway: 0, blink: true, top: 0.45 },
    draw(g, h) {
      dot(g, 296, h * 0.44, 52, 'rgba(255,220,170,.9)');
      const rnd = seeded(9);
      for (const [base, color, light] of [[0.5, '#5a3f7d', '#8d6aa8'], [0.62, '#35295f', '#ffd97a']]) for (let x = -8; x < W; x += 44) {
        const w = 38 + rnd() * 10, y = h * (base + rnd() * 0.14);
        box(g, x, y, w, h - y, 3, color); if (rnd() < 0.4) line(g, color, 3, [[x + w / 2, y], [x + w / 2, y - 22]]);
        for (let v = y + 12; v < h * 0.9; v += 17) for (let u = x + 7; u < x + w - 9; u += 11) if (rnd() < 0.42) box(g, u, v, 5, 8, 1, light);
      }
      box(g, 0, h * 0.9, W, h, 0, '#221b45'); for (let x = 12; x < W; x += 60) box(g, x, h * 0.95, 32, 4, 2, '#f5d76e');
    },
  },
  volcan: {
    sky: ['#2a1022', '#8e2b2b'], ink: '#ffe9d6', ball: '#fff3b0', tones: ['#ff5a36', '#ff9a2e', '#ffd04a', '#c9455f', '#a06a7e'], drift: { color: '#ffab4a', n: 22, r: 2.2, vy: -46, sway: 14, blink: true },
    draw(g, h) {
      for (const [x, y, r] of [[196, 0.3, 40], [230, 0.24, 52], [180, 0.17, 46], [260, 0.13, 38]]) dot(g, x, h * y, r, 'rgba(90,50,70,.55)');
      shape(g, '#4a1c2c', [[20, h * 0.86], [160, h * 0.44], [240, h * 0.44], [388, h * 0.86]]);
      shape(g, '#ff7a2e', [[164, h * 0.44], [236, h * 0.44], [224, h * 0.475], [176, h * 0.475]]);
      line(g, '#ff7a2e', 9, [[190, h * 0.46], [180, h * 0.56], [196, h * 0.64], [178, h * 0.78]], [[216, h * 0.46], [232, h * 0.58], [226, h * 0.7]]); line(g, '#ffd04a', 3, [[190, h * 0.46], [180, h * 0.56], [196, h * 0.64], [178, h * 0.78]]);
      hills(g, h, h * 0.81, 12, 4, '#351423'); hills(g, h, h * 0.88, 6, 1, '#ff6a2b'); hills(g, h, h * 0.905, 6, 1.6, '#ffb03a'); hills(g, h, h * 0.94, 6, 3, '#2a0f1c');
    },
  },
  espace: {
    sky: ['#070a24', '#2b1a55'], ink: '#e8e6ff', ball: '#ffffff', tones: ['#ff5fa2', '#ffc24b', '#4be3c1', '#59a8ff', '#b07bff'], drift: { color: '#ffffff', n: 20, r: 1.6, vy: 10, sway: 0, blink: true },
    draw(g, h) {
      const rnd = seeded(6);
      for (let i = 0; i < 90; i++) dot(g, rnd() * W, rnd() * h, 0.5 + rnd() * 1.3, `rgba(255,255,255,${0.3 + rnd() * 0.6})`);
      for (const [x, y, r, c] of [[90, 0.55, 90, 'rgba(120,70,200,.16)'], [320, 0.36, 100, 'rgba(60,120,220,.14)']]) dot(g, x, h * y, r, c);
      const X = 300, Y = h * 0.66;
      dot(g, X, Y, 46, '#e08a5b'); g.save(); g.beginPath(); g.arc(X, Y, 46, 0, TAU); g.clip(); for (const [dy, v, c] of [[-24, 12, '#f0a878'], [2, 9, '#c9704a'], [20, 14, '#f0a878']]) box(g, X - 50, Y + dy, 100, v, 0, c); g.restore();
      g.strokeStyle = '#f7d9a8'; g.lineWidth = 7; g.beginPath(); g.ellipse(X, Y, 80, 17, -0.28, -0.35, Math.PI + 0.35); g.stroke();
      dot(g, 70, h * 0.8, 24, '#9aa5c9'); dot(g, 62, h * 0.79, 6, '#7e89b0'); dot(g, 79, h * 0.815, 4, '#7e89b0');
    },
  },
};

/** Couleur des textes posés sur le décor. */
export const inkOf = (id, night) => (night ? '#ffffff' : DECORS[id].ink);

/** Fond complet d'un monde, dans un repère de 400 sur h. night : un voile pour jouer le soir. */
export function backdrop(g, id, h, night) {
  const d = DECORS[id], sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, d.sky[0]); sky.addColorStop(1, d.sky[1]);
  g.fillStyle = sky; g.fillRect(0, 0, W, h);
  d.draw(g, h);
  if (night) { g.fillStyle = 'rgba(12,14,40,.4)'; g.fillRect(0, 0, W, h); }
}
/** Pollen, bulles, sable, lucioles, neige, étoiles ou braises. */
export function drift(g, id, h, time) {
  const { color, n, r, vy, vx = 0, sway, blink, top = 1 } = DECORS[id].drift, span = h * top + 20;
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = i * 2.399, y = ((((i * 97.3) % span) + time * vy * (0.7 + (i % 4) * 0.2)) % span + span) % span - 10, x = (((i * 61.7) % W) + time * vx + Math.sin(time * 0.7 + a) * sway + W * 4) % W;
    g.globalAlpha = blink ? 0.25 + 0.75 * Math.abs(Math.sin(time * 1.1 + a)) : 0.85;
    g.beginPath(); g.arc(x, y, r * (0.6 + (i % 3) * 0.3), 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}

// --- Briques : la matière change avec le monde, les signes des briques spéciales restent les mêmes.
const SHINE = 'rgba(255,255,255,.38)', SHADE = 'rgba(0,0,0,.2)';
const SKINS = {
  prairie: (g, w, h, c) => { box(g, 0, 0, w, h, 7, c); box(g, 4, 2.5, w - 8, 4, 2, SHINE); },
  ocean: (g, w, h, c) => { box(g, 0, 0, w, h, h / 2, c); dot(g, 9, 6.5, 2.6, 'rgba(255,255,255,.75)'); dot(g, 15, 5, 1.4, 'rgba(255,255,255,.6)'); },
  desert: (g, w, h, c) => { box(g, 0, 0, w, h, 2.5, c); box(g, 0, h - 4, w, 4, 2, SHADE); line(g, 'rgba(255,255,255,.3)', 1.5, [[4, 5], [14, 5]], [[22, 8], [31, 8]]); },
  foret: (g, w, h, c) => { box(g, 0, 0, w, h, 5, c); line(g, SHADE, 1.6, [[4, 6], [16, 6], [20, 8], [w - 5, 8]], [[5, 13], [12, 13], [17, 12], [w - 6, 13]]); },
  banquise: (g, w, h, c) => { box(g, 0, 0, w, h, 4, c); g.globalAlpha = 0.5; shape(g, '#fff', [[7, 1], [14, 1], [6, h - 1], [2, h - 1], [2, 12]]); g.globalAlpha = 1; box(g, 0, h - 3.5, w, 3.5, 2, 'rgba(40,90,160,.25)'); },
  ville: (g, w, h, c) => { box(g, 0, 0, w, h, 2, c); for (const x of [6, 15, 24]) box(g, x, 5, 6, 9, 1, 'rgba(255,255,255,.55)'); },
  volcan: (g, w, h, c) => { box(g, 0, 0, w, h, 4, '#4b2230'); box(g, 1.5, 1.5, w - 3, h - 3, 3, c); line(g, 'rgba(70,20,30,.55)', 2, [[5, 2], [11, 8], [8, 17]], [[21, h - 2], [25, 10], [32, 6]]); },
  espace: (g, w, h, c) => { box(g, 0, 0, w, h, 5, c); box(g, 2.5, 2.5, w - 5, h - 5, 3, 'rgba(10,10,40,.72)'); box(g, 6, h - 7, w - 12, 2.4, 1, c); },
};
const crack = (g, n) => { line(g, 'rgba(0,0,0,.55)', 1.8, [[10, 1], [14, 7], [11, 11]], ...(n > 1 ? [[[25, 18], [22, 11], [28, 6], [26, 1]]] : [])); };
const MARKS = {
  b(g, x, y) { dot(g, x - 1, y + 1.5, 6, '#23263a'); dot(g, x - 3, y - 0.5, 1.6, '#fff'); line(g, '#23263a', 2, [[x + 3, y - 3], [x + 6, y - 6]]); dot(g, x + 7, y - 7, 2.2, '#ffd23f'); },
  c(g, x, y) { box(g, x - 2.5, y - 10, 5, 19, 0, '#fff'); line(g, '#fff', 2.4, [[x, y - 5], [x - 6, y - 8], [x - 6, y - 3], [x, y - 5], [x + 6, y - 8], [x + 6, y - 3], [x, y - 5]]); },
  k(g, x, y) { g.strokeStyle = '#3f3417'; g.lineWidth = 2.6; g.beginPath(); g.arc(x - 6, y, 3.8, 0, TAU); g.stroke(); line(g, '#3f3417', 2.6, [[x - 2, y], [x + 9, y], [x + 9, y + 4]], [[x + 5, y], [x + 5, y + 3]]); },
  l(g, x, y) { g.strokeStyle = '#ffe08a'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y - 2, 4, Math.PI, 0); g.stroke(); box(g, x - 6, y - 2, 12, 9, 2, '#ffe08a'); dot(g, x, y + 2, 1.6, '#3a3f58'); },
  n(g, x, y) { dot(g, x - 5, y, 4.6, '#fff'); dot(g, x + 6, y, 4.6, '#fff'); },
  m(g, x, y) { shape(g, '#fff', [[x - 12, y], [x - 6, y - 5], [x - 6, y + 5]]); shape(g, '#fff', [[x + 12, y], [x + 6, y - 5], [x + 6, y + 5]]); },
  r(g, x, y) { g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, 5.5, -0.6, 4.4); g.stroke(); shape(g, '#fff', [[x + 1, y - 8], [x + 9, y - 5], [x + 3, y - 0.5]]); },
  f(g, x, y) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 1, 6.5, Math.PI, 0); g.lineTo(x + 6.5, y + 6); g.lineTo(x + 2.5, y + 3.5); g.lineTo(x, y + 6); g.lineTo(x - 2.5, y + 3.5); g.lineTo(x - 6.5, y + 6); g.fill(); dot(g, x - 2.4, y - 1, 1.3, '#3a3f58'); dot(g, x + 2.4, y - 1, 1.3, '#3a3f58'); },
};
const FLAT = { x: '#8d97ad', b: '#ff7f50', k: '#ffcf40', l: '#535b7a', r: '#3fae7a', f: '#8c93b8' };
/** Dessine une brique au coin 0, 0. k : sorte, tone : couleur, hp : coups restants. */
export function brick(g, id, { k, tone, hp }) {
  const w = BW - 3, h = BH - 3, x = w / 2, y = h / 2;
  if (k === 'v') {
    box(g, 0, 0, w, h, 4, 'rgba(255,255,255,.34)'); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2; g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, 4); g.stroke();
    return line(g, 'rgba(255,255,255,.9)', 2, [[7, 12], [13, 5]], [[13, 13], [18, 7]]);
  }
  if (k === 'x') {
    box(g, 0, 0, w, h, 3, '#59627c'); box(g, 0, 0, w, h - 3, 3, FLAT.x); box(g, 3, 2.5, w - 6, 4, 2, 'rgba(255,255,255,.45)');
    for (const u of [5, w - 5]) for (const v of [5, h - 7]) dot(g, u, v, 1.7, '#4b536b');
    return;
  }
  SKINS[id](g, w, h, FLAT[k] ?? DECORS[id].tones[tone]);
  if (k === 'd' || k === 't') {
    g.strokeStyle = 'rgba(0,0,0,.38)'; g.lineWidth = k === 't' ? 4 : 2.6; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 4); g.stroke();
    const done = (k === 't' ? 3 : 2) - hp;
    if (done) crack(g, done);
  }
  MARKS[k]?.(g, x, y);
}

// --- Bonus : une pastille ronde, sombre pour les pièges.
const SIGNS = {
  wide: g => { box(g, -11, -3, 22, 6, 3, '#fff'); }, small: g => { box(g, -5, -3, 10, 6, 3, '#fff'); },
  many: g => { for (const [x, y] of [[-6, 3], [6, 3], [0, -5]]) dot(g, x, y, 4, '#fff'); },
  slow: g => { for (const [x, c] of [[-3, 0], [3, 0]]) line(g, '#fff', 3.4, [[x, -6 + c], [x, 6]]); },
  fast: g => { shape(g, '#fff', [[-8, -6], [0, 0], [-8, 6]]); shape(g, '#fff', [[0, -6], [8, 0], [0, 6]]); },
  fire: g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(9, 0, 5, 6); g.quadraticCurveTo(0, 11, -5, 6); g.quadraticCurveTo(-8, 1, -3, -2); g.quadraticCurveTo(0, -4, 0, -10); g.fill(); },
  sticky: g => { g.strokeStyle = '#fff'; g.lineWidth = 4.4; g.beginPath(); g.arc(0, -1, 6, 0, Math.PI, false); g.moveTo(-6, -1); g.lineTo(-6, -7); g.moveTo(6, -1); g.lineTo(6, -7); g.stroke(); },
  laser: g => { for (const x of [-6, 6]) box(g, x - 1.8, -8, 3.6, 11, 1.8, '#fff'); box(g, -9, 5, 18, 4, 2, '#fff'); },
  net: g => line(g, '#fff', 2.4, [[-10, -4], [10, -4]], [[-10, 4], [10, 4]], [[-5, -8], [-5, 8]], [[5, -8], [5, 8]]),
  life: g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 8); g.bezierCurveTo(-15, -2, -6, -12, 0, -4); g.bezierCurveTo(6, -12, 15, -2, 0, 8); g.fill(); },
};
const HUE = { wide: '#3d7fe0', many: '#2ba39a', slow: '#4a8f3f', fire: '#ef6a2a', sticky: '#b5569f', laser: '#d9384f', net: '#6a5bd0', life: '#e0407a', small: '#3a3f58', fast: '#3a3f58' };
export function badge(g, kind, x, y) {
  g.save(); g.translate(x, y);
  dot(g, 0, 2, 15, 'rgba(0,0,0,.22)'); dot(g, 0, 0, 15, '#fff'); dot(g, 0, 0, 13, HUE[kind]); SIGNS[kind](g);
  g.restore();
}
/** Cœur d'une vie, ou étoile d'un niveau. */
export function heart(g, x, y, k, color) {
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = color; g.beginPath(); g.moveTo(0, 8); g.bezierCurveTo(-15, -2, -6, -12, 0, -4); g.bezierCurveTo(6, -12, 15, -2, 0, 8); g.fill(); g.restore();
}
/** Copie en image, pour ne dessiner chaque sorte de brique qu'une fois. */
export function stamp(scale, paint, w = BW, h = BH) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(clamp(w * scale, 1, 4096)); c.height = Math.ceil(clamp(h * scale, 1, 4096));
  const g = c.getContext('2d');
  g.scale(scale, scale); paint(g);
  return c;
}
