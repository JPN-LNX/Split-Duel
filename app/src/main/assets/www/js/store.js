// Réglages gardés sur le téléphone, même après fermeture.
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('splitduel.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('splitduel.' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
