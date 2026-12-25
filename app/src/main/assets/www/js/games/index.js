// Registre des jeux : l'ordre ici est celui du menu.
import pong from './pong.js';
import hockey from './hockey.js';
import sumo from './sumo.js';
import align from './align.js';
import race from './race.js';
import blocks from './blocks.js';
import taupes from './taupes.js';
import couteaux from './couteaux.js';
import canons from './canons.js';
import tanks from './tanks.js';
import serpents from './serpents.js';
import souris from './souris.js';
import briques from './briques.js';
import asteroides from './asteroides.js';
import bombes from './bombes.js';
import envahisseurs from './envahisseurs.js';
import bulles from './bulles.js';
import flipper from './flipper.js';
import chevaliers from './chevaliers.js';
import corde from './corde.js';
import morpion from './morpion.js';
import carres from './carres.js';
import dames from './dames.js';
import echecs from './echecs.js';
import murs from './murs.js';
import reversi from './reversi.js';
import territoires from './territoires.js';
import allumettes from './allumettes.js';
import dominos from './dominos.js';
import chifoumi from './chifoumi.js';
import calcul from './calcul.js';

export const GAMES = [
  pong, hockey, sumo, align, race, blocks, taupes, couteaux,
  canons, tanks, serpents, souris, briques,
  asteroides, bombes, envahisseurs, bulles, flipper, chevaliers, corde, morpion, carres, dames, echecs, reversi, murs, territoires, allumettes, dominos, chifoumi, calcul,
];

/** Catégories du menu. Ce qui n'est ni plateau ni réflexion est de l'action. */
const BOARD = ['align', 'dames', 'echecs', 'reversi', 'murs', 'dominos'];
const MIND = ['blocks', 'morpion', 'carres', 'territoires', 'allumettes', 'chifoumi', 'calcul'];
export const category = g => (BOARD.includes(g.id) ? 'plateau' : MIND.includes(g.id) ? 'reflexion' : 'action');
/** Jeux où le téléphone sait jouer à la place du deuxième joueur. */
const SOLO = ['align', 'morpion', 'carres', 'dames', 'echecs', 'reversi', 'murs', 'territoires', 'allumettes', 'dominos'];
export const canSolo = g => SOLO.includes(g.id);
