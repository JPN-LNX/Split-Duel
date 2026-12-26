// Deux versions du même style : « Neige », où le blanc domine, et « Nuit », pour le soir.
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** Mélange de deux couleurs : t = 0 donne a, t = 1 donne b. */
export const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

const MODES = {
  neige: {
    fg: ['#5a43b0', '#128a63'], bg: ['#f6f7fa', '#f6f7fa'], // le joueur 0 (bas) est violet, le joueur 1 (haut) est vert
    accent: '#ff7d5c', deep: '#e8623f',                     // à tout le monde : balles, pièges, boutons ronds
    board: '#ffffff', board2: '#e9ecf2',                    // plateaux et leurs cases ou bordures
    hint: '#ffb199', wall: '#8f97ab', grey: '#949bb0', shade: 'rgba(70,80,110,.1)',
    dark: '#3f4458',                                        // dessins posés sur l'accent
    cat: ['#3f4458', '#ffb199'],                            // chat : corps, traits
    // Dessins du menu : couleur principale, touche de couleur.
    tones: ['#5a43b0', '#128a63', '#f0a31c', '#e0577f', '#2f7fc4'], // bulles
    tiles: [['#5a43b0', '#ff7d5c'], ['#128a63', '#ff7d5c'], ['#e0577f', '#f5b43c'], ['#2f7fc4', '#ff7d5c']],
  },
  nuit: {
    fg: ['#ab97fa', '#45cf9d'], bg: ['#171a36', '#171a36'],
    accent: '#ff8a6b', deep: '#d9603f', board: '#232849', board2: '#363d6b',
    hint: '#a85d57', wall: '#7079ad', grey: '#8b93c2', shade: 'rgba(5,6,20,.24)',
    dark: '#2a2440', cat: ['#eceafb', '#3a3157'],
    tones: ['#ab97fa', '#45cf9d', '#f5b43c', '#ff7fa6', '#5aa9f5'],
    tiles: [['#ab97fa', '#ff8a6b'], ['#45cf9d', '#ff8a6b'], ['#ff8db0', '#f5b43c'], ['#6db5f7', '#ff8a6b']],
  },
};
/** Couleurs que chaque joueur peut prendre : [Neige, Nuit]. Le corail n'y est pas : il est commun aux deux. */
export const HUES = {
  violet: ['#5a43b0', '#ab97fa'], vert: ['#128a63', '#45cf9d'], bleu: ['#1f6fc2', '#62aef7'],
  rose: ['#c93a72', '#ff86b0'], ocre: ['#a26a00', '#f2b84a'], ardoise: ['#3f4458', '#dfe4f7'],
};
/** Couleurs du moment. L'objet change sur place : ne pas en garder de copie. */
export const COLORS = { ...MODES.neige, night: false };
export const FONT = 'Fredoka, system-ui, sans-serif';
/** Passe en Neige ou en Nuit, avec les couleurs choisies par les deux joueurs. */
export function useNight(night, hues = ['violet', 'vert']) {
  Object.assign(COLORS, MODES[night ? 'nuit' : 'neige'], { night: !!night, fg: hues.map(h => HUES[h][night ? 1 : 0]) });
}
