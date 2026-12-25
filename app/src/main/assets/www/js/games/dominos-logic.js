// Dominos classiques, du double blanc au double six, avec pioche. Une manche entre deux joueurs.
export const HAND = 7;
export const points = hand => hand.reduce((n, t) => n + t.a + t.b, 0);

export class Table {
  /** rnd : générateur aléatoire ; counts[p] : dominos distribués au joueur p. */
  constructor(rnd, turn, counts = [HAND, HAND]) {
    this.pile = [];
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) this.pile.push({ a, b });
    for (let i = this.pile.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [this.pile[i], this.pile[j]] = [this.pile[j], this.pile[i]];
    }
    this.hands = counts.map(n => this.pile.splice(0, n));
    this.turn = turn;
    this.chain = []; // de gauche à droite : { a, b, by }, a du côté gauche
    this.first = 0;  // rang du premier domino posé
  }
  /** Bouts où le domino peut aller : 'left', 'right'. */
  sides(t) {
    if (!this.chain.length) return ['right'];
    const l = this.chain[0].a, r = this.chain.at(-1).b;
    return [...(t.a === l || t.b === l ? ['left'] : []), ...(t.a === r || t.b === r ? ['right'] : [])];
  }
  canPlay(p) { return this.hands[p].some(t => this.sides(t).length); }
  mustDraw() { return !this.canPlay(this.turn) && this.pile.length > 0; }
  mustPass() { return !this.canPlay(this.turn) && !this.pile.length; }
  draw() { this.hands[this.turn].push(this.pile.pop()); }
  pass() { this.turn = 1 - this.turn; }
  play(t, side) {
    const p = this.turn, hand = this.hands[p];
    if (!hand.includes(t) || !this.sides(t).includes(side)) return false;
    hand.splice(hand.indexOf(t), 1);
    const flip = { a: t.b, b: t.a, by: p }, keep = { a: t.a, b: t.b, by: p };
    if (side === 'left') { this.chain.unshift(t.b === this.chain[0].a ? keep : flip); this.first++; }
    else this.chain.push(!this.chain.length || t.a === this.chain.at(-1).b ? keep : flip);
    this.turn = 1 - p;
    return true;
  }
  /** Choix du téléphone : { tile, side }. Facile : au hasard. Sinon, il se débarrasse des gros dominos ; difficile : il garde aussi de quoi rejouer. */
  pick(level, rnd = Math.random) {
    const hand = this.hands[this.turn], l = this.chain[0]?.a, r = this.chain.at(-1)?.b;
    const list = hand.flatMap(tile => this.sides(tile).map(side => {
      const at = side === 'left' ? l : r, next = tile.a === at ? tile.b : tile.a, ends = [next, side === 'left' ? r : l];
      const follow = hand.filter(q => q !== tile && ends.some(n => q.a === n || q.b === n)).length;
      const value = level === 'easy' ? 0 : tile.a + tile.b + (level === 'hard' ? follow * 4 + (tile.a === tile.b ? 3 : 0) : 0);
      return { tile, side, value: value + rnd() };
    }));
    return list.sort((x, y) => y.value - x.value)[0];
  }
  /** undefined en cours, null pour une égalité, sinon le gagnant. */
  winner() {
    const p = this.hands.findIndex(h => !h.length);
    if (p >= 0) return p;
    if (this.pile.length || this.canPlay(0) || this.canPlay(1)) return undefined;
    const [x, y] = this.hands.map(points);
    return x === y ? null : x < y ? 0 : 1; // jeu bloqué : le moins de points gagne
  }
}

/**
 * Un bras de la chaîne, en unités d'un demi-domino : il part vers la droite et serpente vers le bas.
 * Les doubles se posent en travers, sauf dans les virages. half : demi-largeur ; start : bord du premier domino.
 */
function arm(list, start, tall, half) {
  let x = start, y = 0, dir = 1, edge = tall, fresh = false;
  const next = double => {
    const cross = double && !fresh, len = cross ? 1 : 2;
    if (x + len <= half) {
      const spot = { x: dir * (x + len / 2), y, angle: (dir > 0 ? 0 : Math.PI) + (cross ? Math.PI / 2 : 0) };
      return { spot, go() { x += len; edge = cross ? 1 : 0.5; fresh = false; } };
    }
    const spot = { x: dir * (x - 0.5), y: y + edge + 1, angle: Math.PI / 2 };
    return { spot, go() { y += edge + 2.5; x = -x; dir = -dir; edge = 0.5; fresh = true; } };
  };
  const spots = list.map(t => { const n = next(t.a === t.b); n.go(); return n.spot; });
  const end = next(false).spot;
  return { spots, end, depth: Math.max(1, ...[...spots, end].map(q => q.y + 1)) };
}

/** Place toute la chaîne autour du premier domino. Renvoie la taille d'un demi-domino, les places et les deux bouts. */
export function layout(chain, first, width, height) {
  if (!chain.length) return { size: 22, spots: [], ends: { right: { x: 0, y: 0, angle: 0 } } };
  const double = chain[first].a === chain[first].b, start = double ? 0.5 : 1, tall = double ? 1 : 0.5;
  for (const size of [22, 19, 16.5, 14.5, 12.5, 10.5]) {
    const half = width / 2 / size;
    const right = arm(chain.slice(first + 1), start, tall, half);
    const left = arm(chain.slice(0, first).reverse(), start, tall, half);
    if (Math.max(right.depth, left.depth) * size > height / 2 && size > 10.5) continue;
    const put = q => ({ x: q.x * size, y: q.y * size, angle: q.angle });
    // Le bras gauche est le même, tourné d'un demi-tour : a et b y sont donc déjà dans le bon sens.
    const turn = q => ({ x: -q.x * size, y: -q.y * size, angle: q.angle });
    return {
      size,
      spots: [...left.spots.map(turn).reverse(), { x: 0, y: 0, angle: double ? Math.PI / 2 : 0 }, ...right.spots.map(put)],
      ends: { left: turn(left.end), right: put(right.end) },
    };
  }
}
