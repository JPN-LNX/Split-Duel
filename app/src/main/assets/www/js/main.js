import { Match } from './engine.js';
import { audio } from './audio.js';
import { onTap } from './tap.js';
import { COLORS, FONT, HUES, useNight } from './theme.js';
import { DUELS, GAMES, category } from './games/index.js';
import { hasBot, pilot } from './bots.js';
import { store } from './store.js';
import { LANGS, about, language, rtl, setLanguage, t } from './lang.js';
import { AVATARS, SAFE, face, players, savePlayers } from './profile.js';
import { PHONE, erase, ident, others, record, versus } from './duels.js';
import { hasNext, paintVoyage, recordOf, saveLevel, stageName, starRow, voyagePage } from './page-voyage.js';
import { cupOver, cupScore, cupWinner, drawCup, swapGame } from './cup.js';

const $ = id => document.getElementById(id);
const byId = id => GAMES.find(g => g.id === id);
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const pressed = on => `aria-pressed="${!!on}"`;

let levels = store.get('levels', ['adult', 'adult']);
if (!Array.isArray(levels) || levels.length !== 2) levels = ['adult', 'adult'];
let game = null, match = null, ready = [false, false];
let solo = store.get('seul', false) === true, phoneLevel = store.get('telephone', 'easy');
if (!['easy', 'medium', 'hard'].includes(phoneLevel)) phoneLevel = 'easy';
const listOf = v => (Array.isArray(v) ? v.filter(byId) : []);
let favourites = listOf(store.get('favoris', [])), filter = 'tous';
const book = store.get('duels', {});
let cup = store.get('tournoi', null);
if (!cup || listOf(cup.ids).length !== cup.ids?.length || !Array.isArray(cup.won)) cup = null;
let inCup = false; // la partie en cours compte pour le tournoi
audio.muted = store.get('muted', false) === true;

// --- Joueurs
const nameOf = who => (who === PHONE ? t('Téléphone') : /^#\d$/.test(who) ? t(`Joueur ${who[1]}`) : who);
/** Identifiants des deux adversaires du moment, pour l'historique. */
const seats = (alone = solo) => [ident(players[0].name, 0), alone ? PHONE : ident(players[1].name, 1)];
const faceOf = (p, alone = solo) => face(p && alone ? 'robot' : players[p].face, 'currentColor', COLORS.board);

// --- Écrans
const TABS = ['menu', 'cup', 'duels', 'settings'], SCREENS = ['home', 'setup', 'result', 'paused', 'welcome', 'voyage'];
let tab = 'menu';
function show(id) {
  for (const s of SCREENS) $(s).hidden = s !== id;
  const playing = !!match;
  $('game').hidden = !playing;
  $('pause').hidden = !playing || id !== null;
}
function stop() { match?.destroy(); match = null; }

const DRAW = { menu: drawMenu, cup: drawCupPage, duels: drawDuels, settings: drawSettings };
function open(name) {
  stop();
  tab = name;
  for (const v of TABS) $(v).hidden = v !== name;
  for (const b of $('tabs').children) b.setAttribute('aria-current', b.dataset.tab === name);
  if (name !== 'menu') $(name).scrollTop = 0; // le menu, lui, garde sa position
  DRAW[name]();
  show('home');
}
const leave = () => (game?.alone ? openVoyage() : open(inCup ? 'cup' : 'menu'));

// --- Page des jeux
const icon = (g, [ink, spot]) => `<svg class="icon" viewBox="-68 -62 136 124" aria-hidden="true">${g.icon(ink, COLORS.board, spot)}</svg>`;
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1L6.4 20l1.2-6.2L3 9.5l6.3-.8z"/></svg>';
const CATS = [['tous', 'Tous'], ['action', 'Action'], ['plateau', 'Plateau'], ['reflexion', 'Réflexion']];
const shown = () => GAMES.filter(g => (filter === 'tous' || category(g) === filter));

function drawMenu() {
  const list = shown(), fav = g => favourites.includes(g.id);
  for (const b of $('solo').children) b.setAttribute('aria-pressed', solo === (b.dataset.solo === '1'));
  $('cats').innerHTML = CATS.map(([id, label]) => `<button data-cat="${id}" ${pressed(id === filter)}>${t(label)}</button>`).join('');
  // Favoris d'abord. Deux cases voisines n'ont jamais la même couleur.
  $('games').innerHTML = [...list.filter(fav), ...list.filter(g => !fav(g))].map((g, i) => {
    const tile = COLORS.tiles[i % COLORS.tiles.length], on = fav(g);
    return `<div class="game"><button data-id="${g.id}" style="--k:${tile[0]}">${icon(g, tile)}<b>${about(g).name}</b>${g.alone && !solo ? `<small>${t('Seul')}</small>` : ''}</button>
      <button class="star" data-star="${g.id}" ${pressed(on)} aria-label="${t(on ? 'Retirer des favoris' : 'Ajouter aux favoris')}">${STAR}</button></div>`;
  }).join('');
}
onTap($('menu'), b => {
  const { id, star, cat, solo: alone } = b.dataset;
  if (id) { inCup = false; return setup(byId(id)); }
  if (star) {
    const add = !favourites.includes(star);
    favourites = add ? [star, ...favourites] : favourites.filter(q => q !== star);
    store.set('favoris', favourites);
    drawMenu();
    if (add) $('menu').scrollTo({ top: 0, behavior: 'smooth' }); // on voit où le jeu est rangé
  }
  if (cat) { filter = cat; drawMenu(); $('menu').scrollTop = 0; }
  if (alone) { solo = alone === '1'; store.set('seul', solo); drawMenu(); $('menu').scrollTop = 0; }
  if (b.id === 'mode') switchMode();
  audio.play('tick');
});

// --- Tournoi
const saveCup = () => store.set('tournoi', cup);
const pool = DUELS.map(g => g.id);
function newCup() { cup = drawCup(pool, solo); saveCup(); }
function versusCard([a, b], alone) {
  const who = seats(alone).map(q => esc(nameOf(q)));
  return `<div class="versus"><div class="f0">${faceOf(0, alone)}${who[0]}</div><strong><span class="f0">${a}</span> – <span class="f1">${b}</span></strong><div class="f1">${faceOf(1, alone)}${who[1]}</div></div>`;
}
function drawCupPage() {
  // Tant que rien n'est joué, le tirage suit le choix « À deux » ou « Seul » du menu.
  if (!cup || (!cup.won.length && cup.solo !== solo)) newCup();
  const n = cup.won.length, over = cupOver(cup), w = cupWinner(cup), who = seats(cup.solo);
  const title = over ? `<span class="f${w}">${esc(nameOf(who[w]))}</span> ${t('gagne le tournoi !')}` : n ? t(`Jeu ${n + 1} sur ${cup.ids.length}`) : t('Tournoi');
  const list = cup.ids.map((id, i) => {
    const g = byId(id), tile = COLORS.tiles[i % COLORS.tiles.length], won = cup.won[i];
    const end = won === undefined ? '' : `<span class="f${won}">${faceOf(won, cup.solo)}</span>`;
    return `<button class="item ${i === n && n ? 'now' : ''}" data-swap="${i}" style="--k:${tile[0]}" ${i < n ? 'disabled' : ''}>${icon(g, tile)}<span>${about(g).name}</span>${end}</button>`;
  }).join('');
  $('cup').innerHTML = `<h2>${title}</h2>
    <p>${over ? '' : n ? t('Touche un jeu pour le changer.') : `${t(`${cup.ids.length} jeux à la suite, un vainqueur final.`)} ${t('Touche un jeu pour le changer.')}`}</p>
    <div class="card">${versusCard(cupScore(cup), cup.solo)}</div>
    <div class="list">${list}</div>
    <div class="stack">${over ? `<button class="big" data-cup="new">${t('Nouveau tournoi')}</button>`
      : `<button class="big" data-cup="go">${t(n ? 'Jeu suivant' : 'Commencer')}</button><button data-cup="new">${t(n ? 'Abandonner' : 'Autre tirage')}</button>`}</div>`;
}
onTap($('cup'), b => {
  audio.play('tick');
  if (b.dataset.swap) {
    if (swapGame(cup, +b.dataset.swap, pool)) { saveCup(); drawCupPage(); }
  }
  if (b.dataset.cup === 'new') { newCup(); drawCupPage(); $('cup').scrollTop = 0; }
  if (b.dataset.cup === 'go') {
    inCup = true; solo = cup.solo; store.set('seul', solo);
    setup(byId(cup.ids[cup.won.length]));
  }
});

// --- Historique des duels
let watched = null, sure = false; // paire affichée, null pour les joueurs du moment
function drawDuels() {
  const now = watched ?? seats(), v = versus(book, now), rest = others(book, v.key), who = v.names.map(q => esc(nameOf(q)));
  const list = v.games.filter(([id]) => byId(id)).map(([id, [a, b]], i) => {
    const g = byId(id), tile = COLORS.tiles[i % COLORS.tiles.length];
    const lead = a === b ? t('Égalité') : `${who[a > b ? 0 : 1]} ${t('mène')}`;
    return `<div class="item" style="--k:${tile[0]}">${icon(g, tile)}<span>${about(g).name}<small>${lead}</small></span><b><span class="f0">${a}</span> – <span class="f1">${b}</span></b></div>`;
  }).join('');
  const plain = watched ? `<div class="versus"><div class="f0">${who[0]}</div><strong><span class="f0">${v.total[0]}</span> – <span class="f1">${v.total[1]}</span></strong><div class="f1">${who[1]}</div></div>` : versusCard(v.total, solo);
  $('duels').innerHTML = `<h2>${t('Duels')}</h2><div class="card">${plain}</div>
    ${list ? `<h3>${t('Jeu par jeu')}</h3><div class="list">${list}</div>` : `<p>${t('Aucun duel pour l’instant. Le premier s’affichera ici.')}</p>`}
    ${rest.length ? `<h3>${t('Autres duels')}</h3><div class="list">${rest.map((o, i) => `<button class="item wide" data-pair="${i}"><span>${o.names.map(q => esc(nameOf(q))).join(' – ')}</span><b>${o.total.join(' – ')}</b></button>`).join('')}</div>` : ''}
    ${list ? `<button class="quiet" data-erase>${t(sure ? 'Toucher encore pour effacer' : 'Effacer ces duels')}</button>` : ''}`;
}
onTap($('duels'), b => {
  audio.play('tick');
  const now = watched ?? seats();
  if (b.dataset.pair) { watched = others(book, versus(book, now).key)[b.dataset.pair].names; sure = false; $('duels').scrollTop = 0; }
  else if (sure) { erase(book, now); store.set('duels', book); watched = null; sure = false; }
  else sure = true;
  drawDuels();
});

// --- Réglages : joueurs, couleurs, langue, affichage et son
const hue = h => HUES[h][night ? 1 : 0];
function drawSettings() {
  const cards = [0, 1].map(p => {
    const q = players[p];
    return `<div class="card" data-p="${p}" style="--f:var(--f${p})">
      <div class="who">${faceOf(p, false)}<input maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="${t('Prénom')}" placeholder="${t(`Joueur ${p + 1}`)}" value="${esc(q.name)}"></div>
      <div class="faces" role="group" aria-label="${t('Avatar')}">${Object.keys(AVATARS).map(f => `<button data-face="${f}" ${pressed(f === q.face)} aria-label="${t(f)}">${face(f, 'currentColor', COLORS.board)}</button>`).join('')}</div>
      <div class="hues" role="group" aria-label="${t('Couleur')}">${Object.keys(HUES).map(h => `<button data-hue="${h}" ${pressed(h === q.hue)} ${h === players[1 - p].hue ? 'disabled' : ''} style="--c:${hue(h)}" aria-label="${t(h)}"></button>`).join('')}</div>
    </div>`;
  }).join('');
  const seg = (label, key, list) => `<div class="line"><span>${t(label)}</span><div class="seg" role="group">${list.map(([v, text, on]) => `<button data-${key}="${v}" ${pressed(on)}>${text}</button>`).join('')}</div></div>`;
  $('settings').innerHTML = `${cards}
    <div class="card"><p>${t('Paires faciles à distinguer, même daltonien')}</p><div class="pairs">${SAFE.map(([a, b], i) =>
      `<button data-safe="${i}" ${pressed(players[0].hue === a && players[1].hue === b)} style="--c:${hue(a)};--d:${hue(b)}" aria-label="${t(a)}, ${t(b)}"></button>`).join('')}</div></div>
    <div class="card">
      <p>${t('Langue')}</p><div class="langs" role="group" aria-label="${t('Langue')}">${Object.entries(LANGS).map(([v, s]) => `<button data-lang="${v}" lang="${v}" ${pressed(v === language())}>${s}</button>`).join('')}</div>
    </div>
    <div class="card">
      ${seg('Affichage', 'night', [['0', t('Neige'), !night], ['1', t('Nuit'), night]])}
      ${seg('Son', 'sound', [['1', t('Activé'), !audio.muted], ['0', t('Coupé'), audio.muted]])}
    </div>
    <button class="quiet" data-tour>${t('Revoir la visite')}</button>`;
}
$('settings').addEventListener('input', e => {
  const p = e.target.closest('.card').dataset.p;
  players[p].name = e.target.value.replace(/^#+/, '');
  watched = null;
  savePlayers();
});
$('settings').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
onTap($('settings'), b => {
  document.activeElement?.blur();
  const d = b.dataset, q = players[b.closest('.card')?.dataset.p];
  if ('tour' in d) { audio.play('tick'); return tour(0); }
  if (b.disabled) return;
  if (d.face) q.face = d.face;
  if (d.hue) q.hue = d.hue;
  if (d.safe) SAFE[d.safe].forEach((h, p) => { players[p].hue = h; });
  if (d.sound) setSound(d.sound === '0');
  savePlayers();
  if (d.lang) { setLanguage(d.lang); labels(); }
  if (d.night && night !== (d.night === '1')) switchMode();
  paint();
  audio.play('tick');
});

// --- Visite de bienvenue : trois écrans au premier lancement
const STEPS = [
  ['Un téléphone, deux joueurs', 'Pose-le à plat entre vous. Chacun joue dans sa moitié.'],
  ['À chacun son niveau', 'Adulte ou Enfant : l’aide va à l’enfant, et la partie reste serrée. Personne avec toi ? Joue contre le téléphone.'],
  ['Partie après partie', 'Enchaîne 5 jeux en tournoi. Tes duels sont gardés. Les noms et les couleurs sont dans Réglages.'],
];
/** Avatar posé dans un dessin de la visite, retourné pour le joueur d'en face. */
const guest = (p, x, y, size, flip = false) => `<g color="var(--f${p})" transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''}">${face(players[p].face, 'currentColor', COLORS.board).replace('<svg', `<svg x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}"`)}</g>`;
const PICTURES = [
  () => `<rect x="62" y="50" width="96" height="160" rx="16" fill="var(--f0)"/><path d="M62 130V66a16 16 0 0 1 16-16h64a16 16 0 0 1 16 16v64z" fill="var(--f1)"/><path d="M72 130H148" stroke="var(--card)" stroke-width="4" stroke-dasharray="7 7"/><circle cx="110" cy="130" r="11" fill="var(--accent)"/><rect x="90" y="70" width="40" height="10" rx="5" fill="var(--card)"/><rect x="90" y="180" width="40" height="10" rx="5" fill="var(--card)"/>${guest(1, 110, 24, 44, true)}${guest(0, 110, 236, 44)}`,
  () => `${guest(0, 58, 72, 78)}${guest(1, 162, 88, 54)}${[[58, '--f0', 1], [162, '--f1', 3]].map(([x, c, n]) => `<rect x="${x - 40}" y="128" width="80" height="34" rx="17" fill="var(--card)" stroke="var(${c})" stroke-width="4"/>${[0, 1, 2].map(i => `<circle cx="${x - 20 + i * 20}" cy="145" r="6" fill="${i < n ? `var(${c})` : 'var(--line)'}"/>`).join('')}`).join('')}<path d="M40 214H180" stroke="var(--line)" stroke-width="9" stroke-linecap="round"/><path d="M110 214l-13 26h26z" fill="var(--accent)"/><circle cx="58" cy="200" r="13" fill="var(--f0)"/><circle cx="162" cy="200" r="13" fill="var(--f1)"/>`,
  () => `<path d="M70 40H150V96a40 40 0 0 1-80 0z" fill="var(--accent)"/><path d="M70 54H44v14a26 26 0 0 0 28 26M150 54h26v14a26 26 0 0 1-28 26" fill="none" stroke="var(--accent)" stroke-width="9"/><path d="M103 130h14v22h-14zM82 152h56v14H82z" fill="var(--accent)"/><path d="M110 58l6.500 13 14.500 2-10.500 10 2.500 14.500-13-7-13 7 2.500-14.500-10.500-10 14.500-2z" fill="var(--card)"/>${[0, 1, 0, 0, 1].map((p, i) => `<circle cx="${38 + i * 36}" cy="206" r="13" fill="var(--f${p})"/>`).join('')}<path d="M51 206H169" stroke="var(--line)" stroke-width="5" stroke-dasharray="10 26"/>`,
];
let step = 0;
function tour(n) {
  step = n;
  const last = n === STEPS.length - 1;
  $('welcome').setAttribute('aria-label', t('Bienvenue'));
  $('welcome').innerHTML = `<svg viewBox="0 0 220 262" aria-hidden="true">${PICTURES[n]()}</svg>
    <h2>${t(STEPS[n][0])}</h2><p>${t(STEPS[n][1])}</p>
    <div class="dots" aria-hidden="true">${STEPS.map((_, i) => `<i ${i === n ? 'class="on"' : ''}></i>`).join('')}</div>
    <div class="stack"><button class="big" data-next>${t(last ? 'C’est parti !' : 'Suivant')}</button><button data-skip ${last ? 'style="visibility:hidden"' : ''}>${t('Passer')}</button></div>`;
  show('welcome');
}
onTap($('welcome'), b => {
  audio.play('tick');
  if ('next' in b.dataset && step < STEPS.length - 1) return tour(step + 1);
  store.set('visite', true);
  open('menu');
});

// --- Préparation d'une partie
const BACK = '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8 2-2-6-6 6-6z"/></svg>';
const backButton = () => `<button class="round" data-act="menu" aria-label="${t('Retour')}">${BACK}</button>`;
const tag = p => `<div class="tag"><span>${esc(nameOf(seats()[p]))}</span>${faceOf(p)}</div>`;

function setup(g = game) {
  stop();
  game = g;
  if (g.alone) return openVoyage(0);
  ready = [false, false];
  const { name, rules } = about(game), level = () => `<div class="levels" role="group" aria-label="${t('Niveau')}"><button data-level="adult">${t('Adulte')}</button><button data-level="child">${t('Enfant')}</button></div>`;
  $('setup').classList.toggle('alone', solo);
  $('setup').innerHTML = backButton() + (solo ? `
    <div class="half p0" data-p="0">${tag(0)}
      <h2>${name}</h2>
      <p>${rules}</p>
      <h3>${t('Ton niveau')}</h3>${level()}
      <p class="help"></p>
      <h3>${t('Le téléphone')}</h3>
      <div class="levels three" role="group">${[['easy', 'Facile'], ['medium', 'Moyen'], ['hard', 'Difficile']].map(([v, s]) => `<button data-phone="${v}">${t(s)}</button>`).join('')}</div>
      <button class="big" data-act="ready"></button>
    </div>` : [1, 0].map(p => `
    <div class="half p${p}" data-p="${p}">${tag(p)}
      <h2>${name}</h2>
      <p>${rules}</p>
      ${level()}
      <p class="help"></p>
      <button class="big" data-act="ready"></button>
    </div>`).join(''));
  drawSetup();
  show('setup');
}
/** Met à jour les boutons sans les recréer : l'autre joueur a peut-être le doigt dessus. */
function drawSetup() {
  for (const half of $('setup').querySelectorAll('.half')) {
    const p = +half.dataset.p;
    for (const b of half.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', b.dataset.level === levels[p]);
    for (const b of half.querySelectorAll('[data-phone]')) b.setAttribute('aria-pressed', b.dataset.phone === phoneLevel);
    half.querySelector('.help').textContent = levels[p] === 'child' ? about(game).childHelp : t('Règles normales, sans aide.');
    const b = half.querySelector('[data-act=ready]');
    b.setAttribute('aria-pressed', ready[p]);
    b.textContent = t(solo ? 'Jouer' : ready[p] ? 'J’attends…' : 'Prêt !');
  }
}
onTap($('setup'), b => {
  if (b.dataset.act === 'menu') return leave();
  const p = +b.closest('.half').dataset.p;
  if (b.dataset.level) {
    levels[p] = b.dataset.level;
    ready[p] = false;
    store.set('levels', levels);
  } else if (b.dataset.phone) store.set('telephone', phoneLevel = b.dataset.phone);
  else ready[p] = !ready[p];
  audio.play('tick');
  if (ready[0] && (solo || ready[1])) play(); else drawSetup();
});

// --- Voyage en briques : la page des niveaux
let stage = 0;
/** at : position de défilement ; sans elle, la page s'ouvre sur le monde du dernier niveau joué. */
function openVoyage(at = null) {
  stop();
  const { name, rules, childHelp } = about(game), kid = levels[0] === 'child';
  $('voyage').innerHTML = voyagePage({
    head: `<div class="row"><button class="round still" data-act="menu" aria-label="${t('Retour')}">${BACK}</button><h2>${name}</h2></div>`, rules,
    level: `<div class="levels" role="group" aria-label="${t('Niveau')}"><button data-level="adult" ${pressed(!kid)}>${t('Adulte')}</button><button data-level="child" ${pressed(kid)}>${t('Enfant')}</button></div>
      <p>${kid ? childHelp : t('Règles normales, sans aide.')}</p>`,
  });
  show('voyage');
  paintVoyage($('voyage'));
  if (at !== null) $('voyage').scrollTop = at;
  else $('voyage').querySelector(`[data-stage="${stage}"]`).closest('.world').scrollIntoView({ block: 'center' });
}
onTap($('voyage'), b => {
  audio.play('tick');
  if (b.dataset.act === 'menu') return open('menu');
  if (b.dataset.level) { levels[0] = b.dataset.level; store.set('levels', levels); return openVoyage($('voyage').scrollTop); }
  if (!b.disabled) { stage = +b.dataset.stage; play(); }
});
function finishVoyage(report) {
  const { won, stars, points } = report, record = won && saveLevel(stage, report), next = won && hasNext(stage);
  audio.play(won ? 'win' : 'hurt');
  $('result').classList.add('alone');
  $('result').innerHTML = `<div class="half p0">${tag(0)}
      <h3>${stageName(stage)}</h3>
      <h2>${t(won ? 'Niveau réussi !' : 'Plus de balles !')}</h2>
      ${won ? starRow(stars) : ''}
      <div class="score">${points}</div>
      <p class="tally">${record ? t('Nouveau record !') : recordOf(stage) ? t(`Record : ${recordOf(stage)}`) : ''}</p>
      <div class="actions">${next ? `<button class="big" data-act="next">${t('Niveau suivant')}</button><button data-act="again">${t('Rejouer')}</button>`
        : `<button class="big" data-act="again">${t('Rejouer')}</button>`}<button data-act="menu">${t('Niveaux')}</button></div>
    </div>`;
  stop();
  show('result');
  resultAt = performance.now();
}

// --- Partie, pause et résultat
function play() {
  stop();
  show(null);
  $('game').hidden = false;
  fit(); // le bouton pause change de place selon le jeu
  const bot = solo && !game.alone ? phoneLevel : null;
  match = new Match({
    canvas: $('game'), game, levels: solo || game.alone ? [levels[0], 'adult'] : [...levels], bot, stage, audio, onEnd: finish,
    pilot: bot && hasBot(game.id) ? (m, g) => pilot(m, g, game.id, bot) : null,
  });
  show(null);
}

let resultAt = 0;
function finish(winner, scores) {
  if (game.alone) return finishVoyage(scores);
  record(book, seats(), game.id, winner);
  store.set('duels', book);
  if (inCup) { cup.won.push(winner); saveCup(); }
  audio.play(solo && winner ? 'hurt' : 'win');
  const wins = versus(book, seats()).games.find(([id]) => id === game.id)[1];
  const buttons = inCup ? `<button class="big" data-act="cup">${t('Suite')}</button>`
    : `<button class="big" data-act="again">${t('Revanche')}</button><button data-act="setup">${t(solo ? 'Niveau' : 'Niveaux')}</button><button data-act="menu">${t('Menu')}</button>`;
  $('result').classList.toggle('alone', solo);
  $('result').innerHTML = (solo ? [0] : [1, 0]).map(p => `
    <div class="half p${p}">${tag(p)}
      <h2>${t(p === winner ? 'Gagné !' : 'Bien joué, presque !')}</h2>
      ${solo && winner ? `<h3>${t('Le téléphone gagne')}</h3>` : ''}
      <div class="score">${solo ? scores.join(' – ') : scores[p]}</div>
      <p class="tally">${t(`Duels gagnés à ce jeu : ${wins[p]}`)}</p>
      <div class="actions">${buttons}</div>
    </div>`).join('');
  stop();
  show('result');
  resultAt = performance.now();
}
onTap($('result'), b => {
  // Les derniers appuis de la partie ne doivent pas valider un bouton.
  if (performance.now() - resultAt < 800) return;
  const act = b.dataset.act;
  if (act === 'next') { stage++; play(); }
  if (act === 'again') play();
  if (act === 'setup') setup();
  if (act === 'menu' || act === 'cup') leave();
});

function pause() {
  if (!match || match.paused) return;
  match.paused = true;
  match.releaseAll();
  show('paused');
}
function resume() { match.paused = false; show(null); }
function setSound(muted) { audio.muted = muted; store.set('muted', muted); labels(); }

// --- Neige ou Nuit, et couleurs des joueurs
const NIGHT = matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;
let phone = new URLSearchParams(location.search).get('nuit'); // l'appli Android le précise, le navigateur non
/** Réglage clair ou sombre du téléphone, ou de la page qui affiche le jeu. */
const phoneNight = () => (phone !== null ? phone === '1' : root.dataset.theme ? root.dataset.theme === 'dark' : NIGHT.matches);
let picked = store.get('nuit', null); // choix fait à la main, null pour suivre le téléphone
let night = null;

function drawMode() {
  const now = typeof picked === 'boolean' ? picked : phoneNight();
  if (now === night) return;
  night = now;
  window.SplitDuelApp?.night(night); // l'appli Android colore le tour de l'écran
  paint();
}
/** Applique les couleurs, puis redessine l'onglet ouvert. */
function paint() {
  useNight(night, players.map(q => q.hue));
  root.dataset.mode = night ? 'nuit' : 'neige';
  const vars = { f0: COLORS.fg[0], f1: COLORS.fg[1], paper: COLORS.bg[0], accent: COLORS.accent, line: COLORS.board2, card: COLORS.board, font: FONT };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty('--' + k, v);
  document.querySelector('meta[name=theme-color]').content = COLORS.bg[0];
  labels();
  // Le champ d'un prénom en cours de frappe ne doit pas être recréé.
  if (document.activeElement?.tagName !== 'INPUT') DRAW[tab]();
  if (!$('welcome').hidden) tour(step);
  if (!$('voyage').hidden) openVoyage($('voyage').scrollTop);
}
/** Change à la main. Revenir au réglage du téléphone, c'est de nouveau le suivre. */
function switchMode() {
  picked = !night === phoneNight() ? null : !night;
  store.set('nuit', picked);
  drawMode();
}
/** Textes fixes de la page. */
function labels() {
  root.lang = language() === 'zh' ? 'zh-Hans' : language();
  root.dir = rtl() ? 'rtl' : 'ltr';
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  const other = t(night ? 'Passer en Neige' : 'Passer en Nuit');
  $('mode').setAttribute('aria-label', other);
  $('night').textContent = other;
  $('sound').textContent = t(audio.muted ? 'Son coupé' : 'Son activé');
  $('pause').setAttribute('aria-label', t('Pause'));
  $('games').setAttribute('aria-label', t('Choisir un jeu'));
}
NIGHT.addEventListener('change', drawMode);
new MutationObserver(drawMode).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
window.splitDuelNight = on => { phone = on ? '1' : '0'; drawMode(); };
drawMode();

onTap($('tabs'), b => { watched = null; sure = false; audio.play('tick'); open(b.dataset.tab); });
onTap($('paused'), b => {
  if (b.id === 'resume') resume();
  if (b.id === 'restart') play();
  if (b.id === 'quit') leave();
  if (b.id === 'night') switchMode();
  if (b.id === 'sound') setSound(!audio.muted);
});
onTap($('pause').parentElement, b => { if (b.id === 'pause') pause(); });
/** Place chaque écran : tout rétrécit sur un écran très petit, et grandit sur une tablette. */
function fit() {
  const { clientWidth: w, clientHeight: h } = $('app');
  const put = (id, x, y, sw, sh, k) => Object.assign($(id).style, { left: `${x}px`, top: `${y}px`, width: `${sw / k}px`, height: `${sh / k}px`, transform: k === 1 ? '' : `scale(${k})` });
  const zoom = (sw, sh, big) => Math.min(1, sw / 360, sh / 640) * Math.max(1, Math.min(sw / big[0], sh / big[1]));
  // Le jeu et les écrans face à face gardent les proportions d'un téléphone tenu droit.
  const sw = Math.min(w, h * 0.625), sh = Math.min(h, w * 2.25), x = (w - sw) / 2, y = (h - sh) / 2, k = zoom(sw, sh, [420, 906]);
  put('game', x, y, sw, sh, 1);
  for (const id of ['setup', 'result']) { put(id, x, y, sw, sh, k); $(id).style.setProperty('--v', `${sh / k / 100}px`); }
  for (const id of ['paused', 'welcome']) put(id, 0, 0, w, h, k);
  $('app').classList.toggle('compact', sh / k < 906 - 0.5);
  const s = Math.max(1, Math.min(sw / 400, sh / 640));
  Object.assign($('pause').style, { left: `${x + 4}px`, top: `${game?.alone ? y + 25 * s - 16 : h / 2 - 16}px`, transform: `scale(${s})` });
  // L'accueil prend toute la place : plus de colonnes sur un écran large.
  const m = Math.min(1, w / 360, h / 480) * Math.max(1, Math.min(1.4, Math.min(w, h) / 600));
  for (const id of ['home', 'voyage']) put(id, 0, 0, w, h, m);
  $('menu').style.setProperty('--row', `${Math.max(150, Math.min(230, (h / m) * 0.25))}px`);
}
addEventListener('resize', fit);
fit();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerup', () => audio.unlock(), true);

/** Bouton Retour d'Android : renvoie true si l'appli l'a utilisé, false pour quitter. */
window.splitDuelBack = () => {
  if (!$('welcome').hidden) { store.set('visite', true); open('menu'); return true; }
  if (!$('voyage').hidden) { open('menu'); return true; }
  if (!$('home').hidden) {
    if (tab === 'menu') return false;
    open('menu');
  } else if (match && !match.paused) pause(); else leave();
  return true;
};
window.splitDuelPause = pause;

open('menu');
if (store.get('visite', false) !== true) tour(0);
