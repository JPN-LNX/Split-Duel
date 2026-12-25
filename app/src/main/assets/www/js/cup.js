// Tournoi : cinq jeux à la suite, un vainqueur final. Sans affichage, pour les tests.
export const LENGTH = 5;

/** Tire des jeux différents au hasard dans la liste d'identifiants. */
export function drawCup(pool, solo = false, rnd = Math.random) {
  const left = [...pool], ids = [];
  while (ids.length < LENGTH && left.length) ids.push(...left.splice(Math.floor(rnd() * left.length), 1));
  return { ids, won: [], solo };
}
/** Remplace un jeu pas encore joué par un autre, absent du tournoi. */
export function swapGame(cup, i, pool, rnd = Math.random) {
  const left = pool.filter(id => !cup.ids.includes(id));
  if (i < cup.won.length || !left.length) return false;
  cup.ids[i] = left[Math.floor(rnd() * left.length)];
  return true;
}
export const cupScore = cup => [0, 1].map(p => cup.won.filter(w => w === p).length);
export const cupOver = cup => cup.won.length >= cup.ids.length;
/** Gagnant du tournoi, une fois tous les jeux joués. */
export function cupWinner(cup) {
  if (!cupOver(cup)) return undefined;
  const [a, b] = cupScore(cup);
  return a > b ? 0 : 1;
}
