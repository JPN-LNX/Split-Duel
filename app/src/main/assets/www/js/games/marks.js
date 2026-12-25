import { disc, rounded } from '../engine.js';
/** Un signe par couleur, pour distinguer les cases ou les bulles sans les couleurs. u : échelle, c : encre. */
export function mark(g, x, y, u, k, c) {
  if (k === 0) disc(g, x, y, 5 * u, c);
  if (k === 1) rounded(g, x - 7 * u, y - 2 * u, 14 * u, 4 * u, 2 * u, c);
  if (k === 2) { rounded(g, x - 6 * u, y - 2 * u, 12 * u, 4 * u, 2 * u, c); rounded(g, x - 2 * u, y - 6 * u, 4 * u, 12 * u, 2 * u, c); }
  if (k === 3) { g.strokeStyle = c; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y, 6 * u, 0, 7); g.stroke(); }
  if (k === 4) { disc(g, x - 5 * u, y, 2.6 * u, c); disc(g, x + 5 * u, y, 2.6 * u, c); }
  if (k === 5) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - 7 * u); g.lineTo(x + 7 * u, y + 5 * u); g.lineTo(x - 7 * u, y + 5 * u); g.fill(); }
}
