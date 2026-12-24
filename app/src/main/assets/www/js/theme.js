// Couleurs, police et matière de l'appli. Les jeux ne connaissent que COLORS.
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** Mélange de deux couleurs : t = 0 donne a, t = 1 donne b. */
export const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

/**
 * fg, bg : pièces et fond du joueur 0 (bas) puis du joueur 1 (haut) ; chaque fg se lit sur les deux bg et sur accent.
 * accent, deep, hint, wall : ce qui est à tout le monde.   tiles : cases du menu [fond, dessin, touche de couleur].
 * matter : 'clay' (relief), 'wash' (aquarelle), 'stars' ou rien.
 */
const STYLES = {
  noir: {
    fg: ['#111111', '#ffffff'], bg: ['#ffffff', '#111111'], accent: '#ff4a24', deep: '#d13511', hint: '#ffb8a6', wall: '#7d1d08', grey: '#8c8c8c',
    font: 'Rethink Sans', tiles: [['#111111', '#ffffff', '#ff4a24'], ['#ffffff', '#111111', '#ff4a24']],
  },
  sorbet: {
    fg: ['#43255c', '#fff6e8'], bg: ['#ffdcb8', '#7d5cc0'], accent: '#f2566f', deep: '#cf3b58', hint: '#ffc2c4', wall: '#7c1636', grey: '#a98aa8',
    font: 'Baloo 2', tiles: [['#ff8f8f', '#43255c', '#fff6e8'], ['#ffd9a8', '#43255c', '#f2566f'], ['#ffe481', '#43255c', '#f2566f'], ['#b7a3f0', '#43255c', '#fff6e8'], ['#c3e6a1', '#43255c', '#f2566f'], ['#a5e3da', '#43255c', '#f2566f']],
  },
  nuit: {
    fg: ['#1c2158', '#fdf0cf'], bg: ['#c9cffa', '#262c6b'], accent: '#d9548f', deep: '#b53a74', hint: '#f7bcd6', wall: '#5c1440', grey: '#8088c4',
    font: 'Quicksand', matter: 'stars', tiles: [['#1f2560', '#fdf0cf', '#f07fb0'], ['#333b86', '#fdf0cf', '#f07fb0']],
  },
  pate: {
    fg: ['#174f4c', '#fff1d0'], bg: ['#f6cf7d', '#2f8f86'], accent: '#e4573d', deep: '#bd3f2a', hint: '#ffc3a8', wall: '#76200f', grey: '#a58d62',
    font: 'Fredoka', matter: 'clay', tiles: [['#2f8f86', '#fff1d0', '#ffb53d'], ['#f6c766', '#174f4c', '#e4573d'], ['#e4694f', '#fff1d0', '#ffd15c'], ['#8fc7e8', '#174f4c', '#e4573d']],
  },
  aquarelle: {
    fg: ['#1f4460', '#fffaf0'], bg: ['#fdf3df', '#4a87a3'], accent: '#e2725b', deep: '#c4553f', hint: '#ffd0bf', wall: '#712718', grey: '#93a6a8',
    font: 'Caveat Brush', matter: 'wash', tiles: [['#fdf6e8', '#1f4460', '#e2725b', '#7fb7c9'], ['#fdf6e8', '#1f4460', '#e2725b', '#f3b48a'], ['#fdf6e8', '#1f4460', '#e2725b', '#a9c78f'], ['#fdf6e8', '#1f4460', '#e2725b', '#e8c35f']],
  },
};
export const style = STYLES[globalThis.location ? new URLSearchParams(location.search).get('style') : ''] ?? STYLES.noir;
export const { matter } = style;
export const COLORS = style;
export const FONT = `"${style.font}", system-ui, sans-serif`;
