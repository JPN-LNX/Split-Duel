// Recherche du meilleur coup pour les jeux de plateau (indices du niveau Enfant).
// Un jeu G fournit : moves(s), play(s, coup) sans modifier s, score(s, p), et
// winner(s) : undefined en cours, null pour une égalité, sinon 0 ou 1. s.turn est le joueur au trait.
function value(G, s, depth, alpha, beta) {
  const w = G.winner(s);
  if (w !== undefined) return w === null ? 0 : (w === s.turn ? 1 : -1) * (10000 + depth);
  if (!depth) return G.score(s, s.turn);
  for (const mv of G.moves(s)) {
    const n = G.play(s, mv);
    const v = n.turn === s.turn ? value(G, n, depth - 1, alpha, beta) : -value(G, n, depth - 1, -beta, -alpha);
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return alpha;
}

/** Meilleur coup à cette profondeur. Avec rnd, un coup au hasard parmi les meilleurs à égalité. */
export function best(G, s, depth, rnd) {
  let move = null, top = -Infinity;
  const list = rnd ? shuffled(G.moves(s), rnd) : G.moves(s);
  for (const mv of list) {
    const n = G.play(s, mv);
    const v = n.turn === s.turn ? value(G, n, depth - 1, top, Infinity) : -value(G, n, depth - 1, -Infinity, -top);
    if (move === null || v > top) { top = v; move = mv; }
  }
  return move;
}

function shuffled(list, rnd) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Part de coups au hasard du téléphone, selon son niveau. */
export const SLIPS = { easy: 0.5, medium: 0.15, hard: 0 };
/** Coup du téléphone. casual(s) : coups raisonnables parmi lesquels il se trompe ; tous par défaut. */
export function phoneMove(G, s, level, depth, { casual = G.moves, rnd = Math.random } = {}) {
  if (rnd() < SLIPS[level]) { const list = casual(s); return list[Math.floor(rnd() * list.length)]; }
  return best(G, s, level === 'hard' ? depth : level === 'medium' ? Math.max(1, depth - 1) : 1, rnd);
}
