// Style « Neige » : le blanc domine, la couleur est réservée aux pièces et aux dessins.
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** Mélange de deux couleurs : t = 0 donne a, t = 1 donne b. */
export const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

export const COLORS = {
  fg: ['#5a43b0', '#128a63'], bg: ['#f6f7fa', '#f6f7fa'], // le joueur 0 (bas) est violet, le joueur 1 (haut) est vert
  accent: '#ff7d5c', deep: '#e8623f',                     // à tout le monde : balles, pièges, boutons ronds
  board: '#ffffff', board2: '#e9ecf2',                    // plateaux et leurs cases ou bordures
  hint: '#ffb199', wall: '#8f97ab', grey: '#949bb0', dark: '#3f4458',
};
export const FONT = 'Fredoka, system-ui, sans-serif';
/** Dessins du menu : [couleur principale, touche de couleur]. */
export const TILES = [['#5a43b0', '#ff7d5c'], ['#128a63', '#ff7d5c'], ['#e0577f', '#f5b43c'], ['#2f7fc4', '#ff7d5c']];
