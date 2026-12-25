// Joueurs : prénom, avatar et couleur de chacun.
import { store } from './store.js';
import { HUES } from './theme.js';

const eyes = (x, y, r, c) => [-x, x].map(v => `<circle cx="${v}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const line = (d, c, w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Petites têtes, dans un carré de -50 à 50. f : couleur du joueur, b : fond. */
export const AVATARS = {
  chat: (f, b) => `<path d="M-37 6L-35-38Q-34-44-29-40L-13-27H13L29-40Q34-44 35-38L37 6Q36 41 0 41T-37 6Z" fill="${f}"/>${eyes(15, 0, 5.5, b)}<path d="M-5 12H5L0 18Z" fill="${b}"/>${line('M-9 25Q-3 28 0 22Q3 28 9 25', b, 3.5)}`,
  ours: (f, b) => `<circle cx="-27" cy="-25" r="15" fill="${f}"/><circle cx="27" cy="-25" r="15" fill="${f}"/><circle cy="4" r="38" fill="${f}"/>${eyes(15, -4, 5.5, b)}<ellipse cy="18" rx="17" ry="13" fill="${b}"/><ellipse cy="13" rx="6" ry="4.5" fill="${f}"/>`,
  lapin: (f, b) => `<ellipse cx="-14" cy="-24" rx="10" ry="25" fill="${f}"/><ellipse cx="14" cy="-24" rx="10" ry="25" fill="${f}"/><ellipse cy="15" rx="32" ry="28" fill="${f}"/>${eyes(13, 9, 5, b)}<rect x="-6" y="22" width="12" height="12" rx="3" fill="${b}"/>${line('M0 24V32', f, 2)}`,
  robot: (f, b) => `<circle cy="-41" r="7" fill="${f}"/>${line('M0-38V-20', f, 6)}<rect x="-44" y="-4" width="88" height="22" rx="8" fill="${f}"/><rect x="-35" y="-26" width="70" height="66" rx="16" fill="${f}"/>${eyes(15, -4, 8, b)}${line('M-14 21H14', b, 6)}`,
  fantome: (f, b) => `<path d="M-33 40V-8A33 33 0 0 1 33-8V40L22 30 11 40 0 30-11 40-22 30Z" fill="${f}" stroke="${f}" stroke-width="4" stroke-linejoin="round"/>${eyes(12, -9, 7, b)}<ellipse cy="11" rx="6" ry="8" fill="${b}"/>`,
  grenouille: (f, b) => `<circle cx="-21" cy="-22" r="16" fill="${f}"/><circle cx="21" cy="-22" r="16" fill="${f}"/><ellipse cy="10" rx="43" ry="31" fill="${f}"/>${eyes(21, -22, 8, b)}${line('M-23 12Q0 32 23 12', b)}`,
  poussin: (f, b) => `${line('M0-38Q-4-48-12-46M0-38Q2-48 9-47', f, 6)}<circle cy="4" r="38" fill="${f}"/>${eyes(16, -5, 5.5, b)}<path d="M-11 8Q0 0 11 8L0 21Z" fill="${b}"/>`,
  monstre: (f, b) => `<path d="M-30-14L-40-42-14-32ZM30-14L40-42 14-32Z" fill="${f}" stroke="${f}" stroke-width="4" stroke-linejoin="round"/><rect x="-37" y="-34" width="74" height="76" rx="34" fill="${f}"/><circle cy="-6" r="16" fill="${b}"/><circle cy="-6" r="7" fill="${f}"/>${line('M-16 21H16', b, 4)}<path d="M-9 21H1L-4 29Z" fill="${b}"/>`,
};
const FACES = Object.keys(AVATARS), COLORS_ID = Object.keys(HUES);
/** Paires bien distinctes pour les principales formes de daltonisme (écart simulé, voir tests). */
export const SAFE = [['bleu', 'ocre'], ['violet', 'ocre'], ['ardoise', 'ocre']];

const BASE = [{ name: '', face: 'chat', hue: 'violet' }, { name: '', face: 'ours', hue: 'vert' }];
/** Répare ce qui a été gardé : un visage et une couleur connus, et deux couleurs différentes. */
export function repair(saved) {
  const out = BASE.map((d, p) => {
    const q = saved?.[p] ?? {};
    return {
      name: typeof q.name === 'string' ? q.name.slice(0, 12) : '',
      face: FACES.includes(q.face) ? q.face : d.face,
      hue: COLORS_ID.includes(q.hue) ? q.hue : d.hue,
    };
  });
  if (out[0].hue === out[1].hue) BASE.forEach((d, p) => { out[p].hue = d.hue; });
  return out;
}
export const players = repair(store.get('joueurs', null));
export const savePlayers = () => store.set('joueurs', players);
export const face = (id, f, b) => `<svg class="face" viewBox="-50 -52 100 100" aria-hidden="true">${AVATARS[id](f, b)}</svg>`;
