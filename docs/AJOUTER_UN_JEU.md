# Ajouter un jeu

1. Créer `app/src/main/assets/www/js/games/mon-jeu.js`, qui exporte par défaut :

   | Champ | Rôle |
   | --- | --- |
   | `id`, `name`, `rules` | Identifiant, nom et règle affichés |
   | `childHelp` | Ce que change le niveau Enfant |
   | `icon` | Vignette SVG, avec `icon()` de `icon.js` |
   | `target` | Manches à gagner |
   | `holdOnStart` | Facultatif : prendre en compte les doigts déjà posés au départ |
   | `scoreY` | Facultatif : distance du score au milieu de l'écran |
   | `create(m)` | Renvoie `{ start(manche), update(dt), draw(g), down?, move?, up? }` |

2. L'ajouter à la liste de `js/games/index.js`. Le menu, le choix du niveau, le décompte,
   le score, la pause et la revanche sont gérés par `engine.js` et `main.js`.

L'écran fait 400 unités de large et `m.h` de haut (640 à 900). Le joueur 0 est en bas, le joueur 1 en haut.

- `m.isChild(p)` : niveau du joueur `p`. Chaque jeu doit en tenir compte.
- `m.win(p, texte)` : `p` gagne la manche ; `m.win(null)` pour une égalité.
- `m.side(p, dessin)` et `m.toSide(p, pt)` : repère vu par le joueur `p`, pour lui dessiner sa moitié à l'endroit.
- `m.sfx(nom)`, `m.buzz(ms)`, `m.burst(x, y, couleur)` : son, vibration, particules.

Mettre les règles dans un fichier `*-logic.js` sans affichage permet de les tester avec `npm test`.
Éviter les noms et l'apparence de jeux déposés.
