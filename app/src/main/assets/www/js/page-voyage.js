// Page de « Voyage en briques » : les mondes, leurs niveaux, et l'aide sur les briques et les bonus.
import { COLORS } from './theme.js';
import { store } from './store.js';
import { t } from './lang.js';
import { BH, BW, GIFTS } from './games/voyage-logic.js';
import { LEVELS, PER_WORLD, WORLDS, isOpen } from './games/voyage-maps.js';
import { backdrop, badge, brick, drift, inkOf } from './games/voyage-decor.js';

const saved = store.get('voyage', {});
/** Résultats par niveau : { s : étoiles, p : points }. */
const won = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
/** Garde le meilleur résultat. Renvoie true si le record de points est battu. */
export function saveLevel(n, { stars, points }) {
  const old = won[n], better = !!old && points > old.p;
  won[n] = { s: Math.max(stars, old?.s ?? 0), p: Math.max(points, old?.p ?? 0) };
  store.set('voyage', won);
  return better;
}
export const recordOf = n => won[n]?.p ?? 0;
/** Niveau à jouer : le suivant du dernier réussi, ou le dernier essayé. */
export function stageToPlay() {
  const last = store.get('voyage-dernier', Math.max(0, ...Object.keys(won).map(Number))), n = Number.isInteger(last) && last >= 0 && last < LEVELS ? last : 0;
  return won[n] && n + 1 < LEVELS ? n + 1 : n;
}
export const played = n => store.set('voyage-dernier', n);
export const hasNext = n => n + 1 < LEVELS;
export const stageName = n => `${t(WORLDS[Math.floor(n / PER_WORLD)].name)} ${Math.floor(n / PER_WORLD) + 1}-${(n % PER_WORLD) + 1}`;

const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500-5.900-3.200-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.900z"/></svg>';
export const starRow = s => `<span class="stars" role="img" aria-label="${s} / 3">${[1, 2, 3].map(i => STAR.replace('<svg', `<svg class="${i <= s ? 'got' : ''}"`)).join('')}</span>`;

const PLAY = '<svg class="mark" viewBox="0 0 24 24"><path d="M7 4.500v15a1 1 0 0 0 1.500.900l12-7.500a1 1 0 0 0 0-1.800l-12-7.500A1 1 0 0 0 7 4.500z"/></svg>';
const LOCK = '<svg class="mark" viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2.500 0h5V8a2.500 2.500 0 0 0-5 0z"/></svg>';

const BRICKS = [
  [{ k: 't', tone: 0, hp: 2 }, 'Épaisse : 2 ou 3 coups.'], [{ k: 'x' }, 'Acier : incassable.'], [{ k: 'b' }, 'Bombe : casse tout autour.'],
  [{ k: 'v' }, 'Verre : la balle la traverse.'], [{ k: 'm', tone: 3 }, 'Mobile : elle va et vient.'], [{ k: 'f' }, 'Fantôme : presque invisible avant le premier coup.'],
  [{ k: 'c', tone: 1 }, 'Cadeau : un bonus à coup sûr.'], [{ k: 'k' }, 'Clé : elle ouvre les cadenas.'], [{ k: 'l' }, 'Cadenas : fermé sans la clé.'],
  [{ k: 'n', tone: 4 }, 'Jumelle : elle libère une balle.'], [{ k: 'r' }, 'Repousse : elle revient, inutile de la finir.'],
];
const BONUS = {
  wide: 'Grande raquette', many: 'Plusieurs balles', slow: 'Balle lente', fire: 'Balle de feu', sticky: 'Raquette collante', laser: 'Laser',
  net: 'Filet', life: 'Vie en plus', small: 'Piège : petite raquette', fast: 'Piège : balle rapide',
};

/** Contenu de la page. now : niveau à jouer, mis en avant ; back : bouton retour ; level : choix Adulte ou Enfant. */
export function voyagePage({ name, back, rules, level, now }) {
  const total = Object.values(won).reduce((s, o) => s + (o?.s ?? 0), 0);
  const worlds = WORLDS.map((w, i) => `<section class="card world">
      <div class="scene"><canvas data-world="${i}"></canvas><h3 style="color:${inkOf(w.id, COLORS.night)}">${i + 1}. ${t(w.name)}</h3></div>
      <div class="stages">${w.maps.map((_, j) => {
        const n = i * PER_WORLD + j, open = isOpen(won, n);
        const under = !open ? LOCK : won[n] ? starRow(won[n].s) : PLAY;
        return `<button data-stage="${n}" class="${n === now ? 'now' : won[n] ? 'done' : ''}" ${open ? '' : 'disabled'} aria-label="${t(`Niveau ${j + 1}`)}"><b>${j + 1}</b>${under}</button>`;
      }).join('')}</div></section>`).join('');
  const sign = (kind, i, s) => `<div class="sign"><canvas data-${kind}="${i}"></canvas><span>${t(s)}</span></div>`;
  const id = WORLDS[Math.floor(now / PER_WORLD)].id;
  return `<div class="row">${back}<h2>${name}</h2><p class="total">${STAR}${total}</p></div>
    <section class="card world hero"><div class="scene"><canvas data-world="${Math.floor(now / PER_WORLD)}"></canvas><h3 style="color:${inkOf(id, COLORS.night)}">${stageName(now)}</h3></div>
      <div class="go"><button class="big" data-stage="${now}">${PLAY}${t('Jouer')}</button>${level}</div></section>
    <h2 class="all">${t('Tous les niveaux')}</h2>${worlds}
    <details class="card"><summary>${t('Briques et bonus')}</summary><p>${rules}</p>
      ${BRICKS.map(([, s], i) => sign('brick', i, s)).join('')}${Object.keys(GIFTS).map((k, i) => sign('gift', i, BONUS[k])).join('')}</details>`;
}
/** Dessine les paysages et les modèles de briques dans les canvas de la page. */
export function paintVoyage(root) {
  const k = Math.min(devicePixelRatio || 1, 2) * 1.2;
  const fill = (c, w, h, fn) => { c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); fn(g); };
  for (const c of root.querySelectorAll('[data-world]')) {
    const id = WORLDS[c.dataset.world].id;
    // Le décor en petite hauteur, sans le haut du ciel.
    fill(c, 400, 160, g => { g.translate(0, -130); backdrop(g, id, 290, COLORS.night); drift(g, id, 290, 3); });
  }
  for (const c of root.querySelectorAll('[data-brick]')) fill(c, BW, BH, g => { g.translate(1.5, 1.5); if (c.dataset.brick === '3') { g.fillStyle = '#52a6d8'; g.fillRect(0, 0, BW - 3, BH - 3); } brick(g, 'prairie', { tone: 0, hp: 1, ...BRICKS[c.dataset.brick][0] }); });
  const kinds = Object.keys(GIFTS);
  for (const c of root.querySelectorAll('[data-gift]')) fill(c, 34, 34, g => badge(g, kinds[c.dataset.gift], 17, 16));
}
