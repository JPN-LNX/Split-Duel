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
export const hasNext = n => n + 1 < LEVELS;
export const stageName = n => `${t(WORLDS[Math.floor(n / PER_WORLD)].name)} ${Math.floor(n / PER_WORLD) + 1}-${(n % PER_WORLD) + 1}`;

const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500-5.900-3.200-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.900z"/></svg>';
export const starRow = s => `<span class="stars" role="img" aria-label="${s} / 3">${[1, 2, 3].map(i => STAR.replace('<svg', `<svg class="${i <= s ? 'got' : ''}"`)).join('')}</span>`;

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

/** Contenu de la page. head : bouton retour et titre ; level : choix Adulte ou Enfant. */
export function voyagePage({ head, rules, level }) {
  const total = Object.values(won).reduce((s, o) => s + (o?.s ?? 0), 0);
  const worlds = WORLDS.map((w, i) => `<section class="card world">
      <div class="scene"><canvas data-world="${i}"></canvas><h3 style="color:${inkOf(w.id, COLORS.night)}">${i + 1}. ${t(w.name)}</h3></div>
      <div class="stages">${w.maps.map((_, j) => {
        const n = i * PER_WORLD + j, open = isOpen(won, n);
        return `<button data-stage="${n}" ${open ? '' : 'disabled'} aria-label="${t(`Niveau ${j + 1}`)}"><b>${j + 1}</b>${starRow(won[n]?.s ?? 0)}</button>`;
      }).join('')}</div></section>`).join('');
  const sign = (kind, i, s) => `<div class="sign"><canvas data-${kind}="${i}"></canvas><span>${t(s)}</span></div>`;
  return `${head}<p>${rules}</p>${level}
    <p class="total">${STAR}<bdi dir="ltr">${total} / ${LEVELS * 3}</bdi></p>${worlds}
    <details class="card"><summary>${t('Briques et bonus')}</summary>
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
