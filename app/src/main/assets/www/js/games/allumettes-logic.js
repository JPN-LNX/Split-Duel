// Allumettes : retirer 1 à 3 allumettes à chaque tour ; celui qui prend la dernière perd.
export const MIN = 15, MAX = 21;
/** Celui qui doit jouer avec 1, 5, 9, 13… allumettes perd si l'autre joue bien. */
export const losing = n => n % 4 === 1;

export const G = {
  /** Nombre de départ au hasard. lucky : joueur qui reçoit la bonne position, ou -1. */
  initial(turn, lucky = -1, rnd = Math.random) {
    const all = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);
    const list = lucky < 0 ? all : all.filter(n => losing(n) === (lucky !== turn));
    return { n: list[Math.floor(rnd() * list.length)], turn, taken: 0 };
  },
  moves: s => [1, 2, 3].filter(k => k <= s.n),
  play: (s, k) => ({ n: s.n - k, turn: 1 - s.turn, taken: k }),
  winner: s => (s.n ? undefined : s.turn),
  score: (s, p) => (losing(s.n) === (s.turn === p) ? -100 : 100),
};
