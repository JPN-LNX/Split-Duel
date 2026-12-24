// Manette sous le doigt, commune au sumo et aux tanks.
export const stick = (pt, time) => ({ id: pt.id, x0: pt.x, y0: pt.y, x: pt.x, y: pt.y, t: time, far: 0 });

/** Suit le doigt. Au-delà de reach, le centre suit aussi : on change de direction sans revenir en arrière. */
export function drag(k, pt, reach) {
  k.x = pt.x; k.y = pt.y;
  const dx = k.x - k.x0, dy = k.y - k.y0, d = Math.hypot(dx, dy);
  k.far = Math.max(k.far, d);
  if (d > reach) { k.x0 = k.x - (dx / d) * reach; k.y0 = k.y - (dy / d) * reach; }
}
