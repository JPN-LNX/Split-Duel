import { Match } from './engine.js';
import { audio } from './audio.js';
import { onTap } from './tap.js';
import { style, matter, light, FONT } from './theme.js';
import { GAMES } from './games/index.js';

const root = document.documentElement;
for (const [k, v] of Object.entries({ f0: style.fg[0], b0: style.bg[0], f1: style.fg[1], b1: style.bg[1], accent: style.accent, loud: light ? 'var(--f)' : style.accent, line: style.board2, soft: style.board, font: FONT })) root.style.setProperty('--' + k, v);
root.dataset.matter = matter ?? '';
root.classList.toggle('light', light);

const $ = id => document.getElementById(id);
const NAMES = ['Joueur noir', 'Joueur blanc'];
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('splitduel.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('splitduel.' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};

let levels = store.get('levels', ['adult', 'adult']);
if (!Array.isArray(levels) || levels.length !== 2) levels = ['adult', 'adult'];
let game = null, match = null, ready = [false, false], wins = [0, 0];
audio.muted = store.get('muted', false) === true;

const SCREENS = ['menu', 'setup', 'result', 'paused'];
function show(id) {
  for (const s of SCREENS) $(s).hidden = s !== id;
  const playing = !!match;
  $('game').hidden = !playing;
  $('pause').hidden = !playing || id !== null;
}

function stop() { match?.destroy(); match = null; }

let scroll = 0; // position dans le menu, pour y revenir après une partie
function menu() { stop(); wins = [0, 0]; show('menu'); $('menu').scrollTop = scroll; }

const BACK = '<button class="round" data-act="menu" aria-label="Retour au menu"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8 2-2-6-6 6-6z"/></svg></button>';

function setup(g = game) {
  if (!$('menu').hidden) scroll = $('menu').scrollTop;
  stop();
  game = g;
  ready = [false, false];
  $('setup').innerHTML = setupHtml();
  drawSetup();
  show('setup');
}
function setupHtml() {
  return BACK + [1, 0].map(p => `
    <div class="half p${p}" data-p="${p}">
      <h2>${game.name}</h2>
      <p>${game.rules}</p>
      <div class="levels" role="group" aria-label="Niveau du ${NAMES[p].toLowerCase()}">
        <button data-level="adult">Adulte</button>
        <button data-level="child">Enfant</button>
      </div>
      <p class="help"></p>
      <button class="big" data-act="ready"></button>
    </div>`).join('');
}
/** Met à jour les boutons sans les recréer : l'autre joueur a peut-être le doigt dessus. */
function drawSetup() {
  for (const half of $('setup').querySelectorAll('.half')) {
    const p = +half.dataset.p;
    for (const b of half.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', b.dataset.level === levels[p]);
    half.querySelector('.help').textContent = levels[p] === 'child' ? game.childHelp : 'Règles normales, sans aide.';
    const b = half.querySelector('[data-act=ready]');
    b.setAttribute('aria-pressed', ready[p]);
    b.textContent = ready[p] ? 'J’attends…' : 'Prêt !';
  }
}

function play() {
  stop();
  show(null);
  $('game').hidden = false;
  match = new Match({ canvas: $('game'), game, levels: [...levels], audio, onEnd: finish });
  show(null);
}

let resultAt = 0;
function finish(winner, scores) {
  wins[winner]++;
  audio.play('win');
  $('result').innerHTML = [1, 0].map(p => `
    <div class="half p${p} ${p === winner ? 'won' : ''}">
      <h2>${p === winner ? 'Gagné !' : 'Bien joué, presque !'}</h2>
      <div class="score">${scores[p]}</div>
      <p class="tally">Duels gagnés : ${wins[p]}</p>
      <div class="actions">
        <button class="big" data-act="again">Revanche</button>
        <button data-act="setup">Niveaux</button>
        <button data-act="menu">Menu</button>
      </div>
    </div>`).join('');
  stop();
  show('result');
  resultAt = performance.now();
}

function pause() {
  if (!match || match.paused) return;
  match.paused = true;
  match.releaseAll();
  show('paused');
}
function resume() { match.paused = false; show(null); }

function soundLabel() { $('sound').textContent = audio.muted ? 'Son coupé' : 'Son activé'; }

// Cases du menu : deux voisines n'ont jamais le même fond.
$('games').innerHTML = GAMES.map((g, i) => {
  const n = style.tiles.length, row = i >> 1;
  const [bg, ink, spot, wash = bg] = style.tiles[(n === 2 ? i + row : i) % n];
  return `<button data-i="${i}" style="--t:${bg};--k:${ink};--w:${wash}"><svg viewBox="-68 -62 136 124" aria-hidden="true">${g.icon(ink, bg, spot)}</svg><b>${g.name}</b></button>`;
}).join('');
onTap($('games'), b => setup(GAMES[b.dataset.i]));
onTap($('setup'), b => {
  if (b.dataset.act === 'menu') return menu();
  const p = +b.closest('.half').dataset.p;
  if (b.dataset.level) {
    levels[p] = b.dataset.level;
    ready[p] = false;
    store.set('levels', levels);
  } else ready[p] = !ready[p];
  audio.play('tick');
  if (ready[0] && ready[1]) play(); else drawSetup();
});
onTap($('result'), b => {
  // Les derniers appuis de la partie ne doivent pas valider un bouton.
  if (performance.now() - resultAt < 800) return;
  const act = b.dataset.act;
  if (act === 'again') play();
  if (act === 'setup') setup();
  if (act === 'menu') menu();
});
onTap($('app'), b => {
  if (b.id === 'pause') pause();
  if (b.id === 'resume') resume();
  if (b.id === 'restart') play();
  if (b.id === 'quit') menu();
  if (b.id === 'sound') { audio.muted = !audio.muted; store.set('muted', audio.muted); soundLabel(); }
});
/** Écran très petit ou tenu couché : les textes rétrécissent au lieu de déborder. */
function fit() {
  const { clientWidth: w, clientHeight: h } = $('app'), k = Math.min(1, w / 360, h / 640);
  for (const id of ['setup', 'result', 'paused']) {
    Object.assign($(id).style, k < 1 ? { width: `${w / k}px`, height: `${h / k}px`, transform: `scale(${k})` } : { width: '', height: '', transform: '' });
  }
}
addEventListener('resize', fit);
fit();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerup', () => audio.unlock(), true);

/** Bouton Retour d'Android : renvoie true si l'appli l'a utilisé, false pour quitter. */
window.splitDuelBack = () => {
  if (!$('menu').hidden) return false;
  if (match && !match.paused) pause(); else menu();
  return true;
};
window.splitDuelPause = pause;

soundLabel();
show('menu');
