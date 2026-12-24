import { Match } from './engine.js';
import { audio } from './audio.js';
import { GAMES } from './games/index.js';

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
  drawSetup();
  show('setup');
}
function drawSetup() {
  $('setup').innerHTML = BACK + [1, 0].map(p => `
    <div class="half p${p}" data-p="${p}">
      <h2>${game.name}</h2>
      <p>${game.rules}</p>
      <div class="levels" role="group" aria-label="Niveau du ${NAMES[p].toLowerCase()}">
        <button data-level="adult" aria-pressed="${levels[p] === 'adult'}">Adulte</button>
        <button data-level="child" aria-pressed="${levels[p] === 'child'}">Enfant</button>
      </div>
      <p>${levels[p] === 'child' ? game.childHelp : 'Règles normales, sans aide.'}</p>
      <button class="big" data-act="ready" aria-pressed="${ready[p]}">${ready[p] ? 'J’attends…' : 'Prêt !'}</button>
    </div>`).join('');
}

function play() {
  stop();
  show(null);
  $('game').hidden = false;
  match = new Match({ canvas: $('game'), game, levels: [...levels], audio, onEnd: finish });
  show(null);
}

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
}

function pause() {
  if (!match || match.paused) return;
  match.paused = true;
  match.releaseAll();
  show('paused');
}
function resume() { match.paused = false; show(null); }

function soundLabel() { $('sound').textContent = audio.muted ? 'Son coupé' : 'Son activé'; }

// Damier : une case sur deux est noire, sur deux colonnes.
$('games').innerHTML = GAMES.map((g, i) => {
  const white = (i + (i >> 1)) % 2, [f, b] = white ? ['#111', '#fff'] : ['#fff', '#111'];
  return `<button data-i="${i}" class="${white ? 'white' : ''}"><svg viewBox="-68 -62 136 124" aria-hidden="true">${g.icon(f, b, '#ff4a24')}</svg><b>${g.name}</b></button>`;
}).join('');
$('games').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) setup(GAMES[b.dataset.i]);
});
$('sound').addEventListener('click', () => { audio.muted = !audio.muted; store.set('muted', audio.muted); soundLabel(); });
$('setup').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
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
$('result').addEventListener('click', e => {
  const act = e.target.closest('button')?.dataset.act;
  if (act === 'again') play();
  if (act === 'setup') setup();
  if (act === 'menu') menu();
});
$('pause').addEventListener('click', pause);
$('resume').addEventListener('click', resume);
$('restart').addEventListener('click', play);
$('quit').addEventListener('click', menu);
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
