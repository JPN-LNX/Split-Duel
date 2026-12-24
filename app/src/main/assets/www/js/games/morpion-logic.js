// Morpion. Après une égalité on joue en version courte : chacun ne garde que 3 signes,
// le plus ancien disparaît, donc il y a toujours un gagnant.
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const cell = (s, i) => (s.marks[0].includes(i) ? 0 : s.marks[1].includes(i) ? 1 : -1);
const lineOf = (s, p) => LINES.find(l => l.every(i => s.marks[p].includes(i)));

export const G = {
  initial: (turn, vanish) => ({ marks: [[], []], turn, vanish }),
  cell,
  line: s => lineOf(s, 0) ?? lineOf(s, 1),
  /** Signe qui disparaîtra au prochain coup du joueur au trait. */
  fading: s => (s.vanish && s.marks[s.turn].length === 3 ? s.marks[s.turn][0] : -1),
  moves: s => [4, 0, 2, 6, 8, 1, 3, 5, 7].filter(i => cell(s, i) < 0),
  play(s, i) {
    const marks = s.marks.map(a => [...a]);
    if (s.vanish && marks[s.turn].length === 3) marks[s.turn].shift();
    marks[s.turn].push(i);
    return { ...s, marks, turn: 1 - s.turn };
  },
  winner(s) {
    for (const p of [0, 1]) if (lineOf(s, p)) return p;
    return s.marks[0].length + s.marks[1].length === 9 ? null : undefined;
  },
  score: () => 0,
};
