// Langues. Le français est écrit dans le code et sert de clé ; les autres langues sont ici.
// Dans une clé, # remplace un nombre : « 3 pions » se cherche sous « # pions ».
import { store } from './store.js';
import { UI as en, GAMES as enGames } from './lang-en.js';
import { UI as es, GAMES as esGames } from './lang-es.js';
import { UI as zh, GAMES as zhGames } from './lang-zh.js';
import { UI as hi, GAMES as hiGames } from './lang-hi.js';
import { UI as ar, GAMES as arGames } from './lang-ar.js';

/** Langues proposées, chacune écrite dans sa langue. */
export const LANGS = { fr: 'Français', en: 'English', es: 'Español', zh: '中文', hi: 'हिन्दी', ar: 'العربية' };
export const WORDS = { en, es, zh, hi, ar }; // lus aussi par les tests
export const GAME_WORDS = { en: enGames, es: esGames, zh: zhGames, hi: hiGames, ar: arGames };
const known = l => Object.hasOwn(LANGS, l);

/** Langue du téléphone, ou l'anglais si elle n'est pas proposée. */
const phone = () => {
  const l = (globalThis.navigator?.language ?? 'fr').toLowerCase().split(/[-_]/)[0];
  return known(l) ? l : 'en';
};
let chosen = store.get('langue', null); // null pour suivre le téléphone
let lang = known(chosen) ? chosen : phone();
let cache = new Map();
export const missing = new Set(); // textes sans traduction, pour les tests

export const language = () => lang;
/** L'arabe s'écrit de droite à gauche. */
export const rtl = () => lang === 'ar';
export function setLanguage(l) { lang = l; cache = new Map(); store.set('langue', l); }

function translate(s) {
  // Deux espaces séparent deux textes indépendants.
  if (s.includes('  ')) return s.split('  ').map(translate).join('  ');
  const numbers = s.match(/\d+/g) ?? [], key = s.replace(/\d+/g, '#');
  const said = WORDS[lang][key];
  if (said === undefined) { if (/\p{L}/u.test(s)) missing.add(s); return s; }
  return said.replace(/#/g, () => numbers.shift());
}
/** Texte dans la langue choisie. */
export function t(s) {
  if (lang === 'fr') return s;
  if (!cache.has(s)) { if (cache.size > 500) cache.clear(); cache.set(s, translate(s)); }
  return cache.get(s);
}
/** Nom, règles et aide d'un jeu dans la langue choisie. */
export function about(game) {
  const [name, rules, childHelp] = GAME_WORDS[lang]?.[game.id] ?? [game.name, game.rules, game.childHelp];
  return { name, rules, childHelp };
}
