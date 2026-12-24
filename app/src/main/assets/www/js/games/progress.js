import { W, COLORS, rounded } from '../engine.js';
/** Barre d'avancement d'une course au score, près du milieu de l'écran (repère du joueur). */
export function progress(g, part) {
  rounded(g, 56, 16, W - 112, 14, 7, COLORS.grey);
  if (part > 0) rounded(g, 56, 16, Math.max(14, (W - 112) * Math.min(1, part)), 14, 7, COLORS.accent);
}
