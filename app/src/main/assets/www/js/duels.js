// Historique des duels : victoires par jeu, pour chaque paire de joueurs. Sans affichage, pour les tests.
/** Nom sous lequel un joueur est enregistré. Sans prénom, c'est sa place : #1 ou #2. */
export const ident = (name, p) => name.replace(/^#+/, '').trim() || `#${p + 1}`;
export const PHONE = '#phone';

/** Les deux noms dans un ordre fixe : changer de côté d'écran garde le même historique. */
function pair(a, b) {
  if (a.toLowerCase() === b.toLowerCase()) b += ' 2';
  const flip = a.toLowerCase() > b.toLowerCase();
  return { flip, names: flip ? [b, a] : [a, b], key: JSON.stringify([a.toLowerCase(), b.toLowerCase()].sort()) };
}

/** Ajoute une victoire du joueur w (0 ou 1) au jeu id. Modifie et renvoie book. */
export function record(book, [a, b], id, w) {
  const { flip, names, key } = pair(a, b);
  const e = (book[key] ??= { names, games: {} });
  e.names = names;
  (e.games[id] ??= [0, 0])[flip ? 1 - w : w]++;
  return book;
}

/** Bilan d'une paire, dans l'ordre demandé : { names, total, games: [[id, [x, y]]] }, les plus joués d'abord. */
export function versus(book, [a, b]) {
  const { flip, key } = pair(a, b);
  const games = Object.entries(book[key]?.games ?? {}).map(([id, [x, y]]) => [id, flip ? [y, x] : [x, y]]);
  games.sort(([, p], [, q]) => q[0] + q[1] - p[0] - p[1]);
  return { key, names: [a, b], total: games.reduce((t, [, [x, y]]) => [t[0] + x, t[1] + y], [0, 0]), games };
}

/** Toutes les paires qui ont joué, sauf celle dont la clé est donnée. */
export const others = (book, except) => Object.entries(book).filter(([key]) => key !== except).map(([, e]) => versus(book, e.names));

export function erase(book, names) { delete book[pair(...names).key]; return book; }
