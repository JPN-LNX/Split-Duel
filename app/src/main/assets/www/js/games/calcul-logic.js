// Questions de calcul, selon le niveau. rnd renvoie un nombre entre 0 et 1.
export function question(child, rnd) {
  const n = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  let text, answer;
  const kind = rnd();
  if (child) {
    if (kind < 0.6) {
      const a = n(1, 9), b = n(1, kind < 0.4 ? 10 - a : 9);
      text = `${a} + ${b}`; answer = a + b;
    } else {
      const a = n(2, 10), b = n(1, a);
      text = `${a} − ${b}`; answer = a - b;
    }
  } else if (kind < 0.4) {
    const a = n(3, 12), b = n(3, 9);
    text = `${a} × ${b}`; answer = a * b;
  } else if (kind < 0.6) {
    const a = n(14, 79), b = n(13, 69);
    text = `${a} + ${b}`; answer = a + b;
  } else if (kind < 0.8) {
    const a = n(31, 99), b = n(12, a - 8);
    text = `${a} − ${b}`; answer = a - b;
  } else {
    const b = n(3, 9);
    answer = n(3, 12);
    text = `${answer * b} ÷ ${b}`;
  }
  // Des réponses proches, avec le piège des dizaines pour l'adulte.
  const choices = new Set([answer]);
  while (choices.size < 4) {
    const v = answer + (!child && rnd() < 0.4 ? (rnd() < 0.5 ? 10 : -10) : n(-4, 4));
    if (v >= 0) choices.add(v);
  }
  return { text, answer, choices: [...choices].map(v => [rnd(), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]) };
}
