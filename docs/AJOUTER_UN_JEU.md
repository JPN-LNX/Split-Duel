# Ajouter un jeu

1. Créer `app/src/main/assets/www/js/games/mon-jeu.js`, qui exporte par défaut :

   | Champ | Rôle |
   | --- | --- |
   | `id`, `name`, `rules` | Identifiant, nom et règle affichés |
   | `childHelp` | Ce que change le niveau Enfant |
   | `icon(f, b, a)` | Contenu SVG de l'icône du menu, entre -60 et 60 : `f` couleur du trait, `b` fond de la case, `a` accent |
   | `target` | Manches à gagner |
   | `holdOnStart` | Facultatif : prendre en compte les doigts déjà posés au départ |
   | `scoreY` | Facultatif : distance du score au milieu de l'écran |
   | `scoreY`, `scoreInverted` | Facultatifs : distance du score au milieu, et score dans la couleur du fond |
   | `create(m)` | Renvoie `{ start(manche), update(dt), draw(g), down?, move?, up? }` |

2. L'ajouter à la liste de `js/games/index.js`. Le menu, le choix du niveau, le décompte,
   le score, la pause et la revanche sont gérés par `engine.js` et `main.js`.

3. Le ranger dans une catégorie au bas de `js/games/index.js` (sans cela, il va dans Action).
4. Ajouter son nom, ses règles et son aide dans chaque `js/lang-*.js`, avec les textes affichés pendant la partie.
   Les textes passent par `m.text()` et `m.win()`, qui les traduisent ; `#` y remplace un nombre. Un test vérifie les règles.
5. Pour jouer seul contre le téléphone : un jeu fait avec `boardGame()` n'a rien d'autre à prévoir. Un jeu d'action
   expose `state`, et son robot s'ajoute dans `js/bots.js`. Sinon, jouer pour le joueur 1 quand `m.bot` vaut `easy`,
   `medium` ou `hard`. N'écrire qu'aux joueurs de `m.seats`.
6. Un jeu pour un seul joueur (`alone: true`) reçoit son niveau dans `m.stage`, peint son décor et remplit `m.report`.
   Il est absent du tournoi et des duels. Voir `voyage.js` et sa page `js/page-voyage.js`.

L'écran fait 400 unités de large et `m.h` de haut (640 à 900). Le joueur 0 est en bas, le joueur 1 en haut.

Style « Neige » (`theme.js`) : fond blanc, joueur 0 violet et joueur 1 vert (`COLORS.fg[p]`), plateaux blancs
(`COLORS.board`, `COLORS.board2`). Le corail (`COLORS.accent`) sert à ce qui est commun : balle, cercle, pièges.
La version « Nuit » change ces couleurs en cours de route : toujours lire `COLORS` dans `draw()`, sans couleur écrite en dur.

- `m.isChild(p)` : niveau du joueur `p`. Chaque jeu doit en tenir compte.
- `m.win(p, texte)` : `p` gagne la manche ; `m.win(null)` pour une égalité.
- `m.side(p, dessin)` et `m.toSide(p, pt)` : repère vu par le joueur `p`, pour lui dessiner sa moitié à l'endroit.
- `m.sfx(nom)`, `m.buzz(ms)`, `m.burst(x, y, couleur)` : son, vibration, particules.

Pour un jeu de plateau au tour par tour, `boardGame()` de `board.js` gère les tours, les indices et les coups à
reprendre : il suffit de fournir les règles et le dessin (voir `reversi.js` et `reversi-logic.js`).

Mettre les règles dans un fichier `*-logic.js` sans affichage permet de les tester avec `npm test`.
Éviter les noms et l'apparence de jeux déposés.
