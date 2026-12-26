# Split Duel

Des mini-jeux pour deux joueurs face à face sur le même téléphone Android, sans connexion.
Chaque joueur choisit son niveau, **Adulte** ou **Enfant**, avant la partie.

« Voyage en briques » se joue seul : 64 niveaux dans 8 mondes (plans dans `js/games/voyage-maps.js`).
On peut aussi jouer seul contre le téléphone (tous les jeux, trois niveaux), enchaîner
un tournoi de cinq jeux, choisir prénoms, avatars et couleurs, et suivre l'historique des duels. L'application
existe en français, anglais, espagnol, chinois simplifié, hindi et arabe ; elle suit la langue du téléphone.
Elle s'adapte aussi aux tablettes. Tout reste sur le téléphone.

| Jeu | But | Aide au niveau Enfant |
| --- | --- | --- |
| Ping-pong | 5 points | Grande raquette, balle plus lente vers l'enfant |
| Air hockey | 5 buts | Grand maillet, but plus petit à défendre |
| Sumo | 3 manches | Sumo plus lourd |
| Quatre en ligne | 2 manches | 3 indices et 2 coups à reprendre par manche |
| Course renversée | 3 manches | Course plus lente, 3 vies |
| Duel de blocs | 2 manches | Chute plus lente, deux fois moins de lignes reçues |
| Tape-taupe | 2 manches de 15 taupes | Taupes plus lentes, pas de hérisson |
| Lancer de couteaux | 3 manches | 6 couteaux au lieu de 8, plus de tolérance |
| Duel de canons | 3 touches | Point de chute affiché, impact plus large |
| Bataille de tanks | 3 manches | Résiste au premier tir, ses tirs ne le blessent pas |
| Serpents | 3 manches | Traverse son propre corps |
| Souris gourmandes | 2 manches | Les chats le chassent moins, et il ne perd rien s'ils l'attrapent |
| Casse-briques | 2 manches | Grande raquette, balles plus lentes, 5 points d'avance |
| Astéroïdes | 3 manches | 4 chocs au lieu de 3, protégé plus longtemps après un rocher |
| Bombes | 3 manches | Ses bombes ne le blessent pas, il résiste à une explosion |
| Envahisseurs | 2 manches | 4 vies au lieu de 3, aliens plus lents |
| Bulles | 2 manches | 4 couleurs au lieu de 5, visée plus longue, deux fois moins de bulles reçues |
| Flipper | 5 points | Longues battes, bille plus lente, un filet par point |
| Chevaliers volants | 5 points | Tombe moins vite, gagne le choc à hauteur égale |
| Tir à la corde | 3 manches | Chaque appui tire presque deux fois plus fort |
| Morpion | 3 manches | 2 indices, 1 coup à reprendre |
| Points et carrés | 1 partie | 3 carrés d'avance, indices, coups à reprendre |
| Dames | 1 partie | 3 pions de moins pour l'adulte, indices, coups à reprendre |
| Échecs | 1 partie | L'adulte joue sans sa dame, pièces en danger signalées, indices, coups à reprendre |
| Reversi | 1 partie | 2 coins offerts, indices, coups à reprendre |
| Murs | 2 manches | 3 murs de plus, chemin montré, indices, coups à reprendre |
| Bataille de territoires | 2 manches | Territoire de départ plus grand, indices, coups à reprendre |
| Allumettes | 3 manches | Nombre de départ favorable, indices, coups à reprendre |
| Dominos | 2 manches | 4 dominos au départ au lieu de 7, dominos jouables marqués |
| Pierre, feuille, ciseaux | 2 manches | 6 cœurs au lieu de 4, un bouclier dès le départ |
| Calcul rapide | 2 manches de 8 réponses | Petites additions et soustractions |

## Technique

Les jeux sont en JavaScript et Canvas, sans bibliothèque, dans `app/src/main/assets/www`.
Une petite activité Android les affiche en plein écran. Ils se testent donc aussi dans un navigateur.

```sh
npm test                      # règles des jeux (Node 22+)
npx serve app/src/main/assets/www   # essayer dans un navigateur
./gradlew assembleDebug       # APK de test : app/build/outputs/apk/debug/
```

Il faut le JDK 17 ou plus et le SDK Android 36. L'APK de test est signé avec `app/debug.keystore`,
une clé publique : il faudra une clé privée, hors du dépôt, pour le Play Store.

Pour ajouter un jeu : [docs/AJOUTER_UN_JEU.md](docs/AJOUTER_UN_JEU.md). Idées : [docs/IDEES.md](docs/IDEES.md).

Police Fredoka, sous licence SIL Open Font (voir `www/fonts`).
