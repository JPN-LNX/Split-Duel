// Petits sons synthétisés : aucun fichier audio à embarquer.
const SOUNDS = {
  tick: [440, 440, 0.09, 'square', 0.1], go: [660, 880, 0.2, 'square', 0.12],
  crumb: [520, 700, 0.045, 'triangle', 0.22],
  hit: [320, 240, 0.06, 'triangle', 0.4], wall: [200, 160, 0.05, 'triangle', 0.3],
  bump: [140, 60, 0.14, 'sine', 0.6], dash: [200, 520, 0.12, 'sawtooth', 0.1],
  drop: [260, 110, 0.1, 'triangle', 0.4], flip: [300, 620, 0.1, 'sine', 0.25],
  clear: [520, 1040, 0.22, 'triangle', 0.35], hurt: [300, 70, 0.3, 'sawtooth', 0.16],
  point: [520, 1040, 0.28, 'square', 0.12], win: [440, 1320, 0.6, 'triangle', 0.4],
};
export const audio = {
  muted: false,
  unlock() {
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch { /* pas de son sur cet appareil */ }
  },
  play(name) {
    if (this.muted || this.ctx?.state !== 'running') return;
    const [f0, f1, len, type, vol] = SOUNDS[name];
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), v = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    v.gain.setValueAtTime(vol, t);
    v.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(v).connect(this.ctx.destination);
    o.start(t); o.stop(t + len);
  },
  buzz(ms) { if (!this.muted) navigator.vibrate?.(ms); },
};
