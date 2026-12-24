// Course renversée : parcours et coureur, sans affichage.
// side 0 = sol (bord du joueur), side 1 = plafond (milieu de l'écran).
import { seeded } from '../engine.js';

export const GRAVITY = 4400, BODY = 18, SPIKE = 26;

/** Vitesse de course (unités/s) à la distance d. */
export const speedAt = d => Math.min(390, 195 + d * 0.016);
export const flipTime = height => Math.sqrt((2 * height) / GRAVITY);

/** Parcours sans fin. Entre deux obstacles il reste toujours le temps de changer de bord. */
export function makeCourse(seed, height) {
  const rnd = seeded(seed), list = [];
  let end = 420, side = 0;
  return {
    list,
    ensure(d) {
      while (end < d) {
        const v = speedAt(end);
        const change = !list.length || rnd() < 0.72;
        if (change && list.length) side = 1 - side;
        const margin = Math.max(0.24, 0.6 - end * 0.00004) + rnd() * 0.45;
        const x = end + v * (flipTime(height) + margin) + BODY * 2;
        const hole = rnd() < 0.45;
        const w = hole ? 70 + rnd() * v * 0.45 : 26 * (1 + Math.floor(rnd() * 3));
        list.push({ x, w, side, hole });
        end = x + w;
      }
      return list;
    },
  };
}

export function makeRunner(lives, pace) {
  return { d: 0, side: 0, y: 0, v: 0, lives, pace, safe: 0, grounded: true, want: 0 };
}

/** Appui : change de bord, avec une petite tolérance si le coureur est encore en l'air. */
export function press(r) { r.want = 0.13; }

/** Avance le coureur. y = hauteur au-dessus du sol. Renvoie 'flip', 'hit' ou null. */
export function stepRunner(r, course, height, dt) {
  let event = null;
  r.d += speedAt(r.d) * r.pace * dt;
  r.safe = Math.max(0, r.safe - dt);
  if (r.want > 0) {
    if (r.grounded) { r.side = 1 - r.side; r.v = 0; r.grounded = false; r.want = 0; event = 'flip'; } else r.want -= dt;
  }
  const top = height - BODY * 2;
  if (!r.grounded) {
    r.v += GRAVITY * dt * (r.side ? 1 : -1);
    r.y += r.v * dt;
    if (r.side ? r.y >= top : r.y <= 0) { r.y = r.side ? top : 0; r.v = 0; r.grounded = true; }
  }
  if (r.safe) return event;
  for (const o of course.ensure(r.d + 700)) {
    if (o.x > r.d + BODY) break;
    if (o.x + o.w < r.d - BODY) continue;
    const gap = o.side ? top - r.y : r.y; // distance au bord qui porte l'obstacle
    const inside = r.d > o.x + 6 && r.d < o.x + o.w - 6;
    const near = r.d + BODY * 0.6 > o.x + 5 && r.d - BODY * 0.6 < o.x + o.w - 5;
    if (o.hole ? inside && gap <= 0.5 && r.grounded : near && gap < SPIKE - 6) {
      r.lives--;
      r.safe = 1.6;
      return 'hit';
    }
  }
  return event;
}
