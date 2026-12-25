// Pierre, feuille, ciseaux avec des cœurs et des pouvoirs. Signes : 0 pierre, 1 feuille, 2 ciseaux.
export const HEARTS = 4;
/** Le signe a bat-il le signe b ? */
export const beats = (a, b) => (a - b + 3) % 3 === 1;
// Gagner avec un signe débloque le pouvoir du même rang.
export const SHIELD = 0, HEAL = 1, DOUBLE = 2;

export class Fight {
  /** gifts[p] : cœurs en plus et bouclier dès le départ. */
  constructor(gifts = [false, false]) {
    this.max = gifts.map(k => HEARTS + (k ? 2 : 0));
    this.hearts = [...this.max];
    this.owned = gifts.map(k => [k, false, false]);
    this.armed = [[false, false, false], [false, false, false]];
  }
  /** Utilise un pouvoir. Le soin agit tout de suite ; les autres s'arment, ou se désarment, pour le duel. */
  use(p, k) {
    if (this.armed[p][k]) { this.armed[p][k] = false; this.owned[p][k] = true; return true; }
    if (!this.owned[p][k] || (k === HEAL && this.hearts[p] >= this.max[p])) return false;
    this.owned[p][k] = false;
    if (k === HEAL) this.hearts[p]++; else this.armed[p][k] = true;
    return true;
  }
  /** Joue un duel. Renvoie { w, lost } : gagnant ou null, et cœurs perdus par l'autre. */
  clash(a, b) {
    if (a === b) return { w: null, lost: 0 }; // égalité : les pouvoirs armés restent prêts
    const w = beats(a, b) ? 0 : 1, l = 1 - w;
    const lost = this.armed[l][SHIELD] ? 0 : Math.min(this.hearts[l], this.armed[w][DOUBLE] ? 2 : 1);
    this.hearts[l] -= lost;
    this.armed = [[false, false, false], [false, false, false]];
    this.owned[w][w ? b : a] = true;
    return { w, lost };
  }
  winner() { const l = this.hearts.indexOf(0); return l < 0 ? undefined : 1 - l; }
}
