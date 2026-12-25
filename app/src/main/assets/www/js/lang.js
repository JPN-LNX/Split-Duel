// Langues. Le français est écrit dans le code et sert de clé ; les autres langues sont ici.
// Dans une clé, # remplace un nombre : « 3 pions » se cherche sous « # pions ».
import { store } from './store.js';
import { EN, EN_GAMES } from './lang-en.js';

const phone = () => ((globalThis.navigator?.language ?? 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
let chosen = store.get('langue', null); // null pour suivre le téléphone
let lang = ['fr', 'en'].includes(chosen) ? chosen : phone();
let cache = new Map();
export const missing = new Set(); // textes sans traduction, pour les tests

export const language = () => lang;
export function setLanguage(l) { lang = l; cache = new Map(); store.set('langue', l); }

function translate(s) {
  // Deux espaces séparent deux textes indépendants.
  if (s.includes('  ')) return s.split('  ').map(translate).join('  ');
  const numbers = s.match(/\d+/g) ?? [], key = s.replace(/\d+/g, '#');
  if (EN[key] === undefined) { if (/\p{L}/u.test(s)) missing.add(s); return s; }
  return EN[key].replace(/#/g, () => numbers.shift());
}
/** Texte dans la langue choisie. */
export function t(s) {
  if (lang === 'fr') return s;
  if (!cache.has(s)) { if (cache.size > 500) cache.clear(); cache.set(s, translate(s)); }
  return cache.get(s);
}
/** Nom, règles et aide d'un jeu dans la langue choisie. */
export function about(game) {
  const [name, rules, childHelp] = (lang === 'en' && EN_GAMES[game.id]) || [game.name, game.rules, game.childHelp];
  return { name, rules, childHelp };
}
