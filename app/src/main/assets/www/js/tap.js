// Appuis sur les boutons, à deux en même temps. Le navigateur n'envoie « click » que pour
// un doigt seul et un appui court : on suit donc chaque doigt nous-mêmes.
let last = -1e9; // dernier appui traité ; le « click » qui le suit est ignoré

/** Appelle fn(bouton) pour chaque appui sur un bouton de root. */
export function onTap(root, fn) {
  const held = new Map();
  root.addEventListener('pointerdown', e => {
    const b = e.target.closest('button');
    if (b && e.button === 0) held.set(e.pointerId, b);
  });
  root.addEventListener('pointerup', e => {
    const b = held.get(e.pointerId);
    held.delete(e.pointerId);
    if (!b?.isConnected) return;
    const r = b.getBoundingClientRect(), slack = 12;
    if (e.clientX < r.left - slack || e.clientX > r.right + slack || e.clientY < r.top - slack || e.clientY > r.bottom + slack) return;
    last = performance.now();
    fn(b);
  });
  root.addEventListener('pointercancel', e => held.delete(e.pointerId));
  // Clavier et lecteur d'écran : un « click » sans doigt.
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && performance.now() - last > 500) fn(b);
  });
}
