# Split Duel

Des mini-jeux pour deux joueurs face à face sur le même téléphone Android, sans connexion.
Chaque joueur choisit son niveau, **Adulte** ou **Enfant**, avant la partie.

| Jeu | But | Aide au niveau Enfant |
| --- | --- | --- |
| Ping-pong | 5 points | Grande raquette, balle plus lente vers l'enfant |
| Air hockey | 5 buts | Grand maillet, but plus petit à défendre |
| Sumo | 3 manches | Sumo plus lourd |
| Quatre en ligne | 2 manches | 3 indices et 2 coups à reprendre par manche |
| Course renversée | 3 manches | Course plus lente, 3 vies |
| Duel de blocs | 2 manches | Chute plus lente, deux fois moins de lignes reçues |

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

Polices Lilita One et Nunito, sous licence SIL Open Font (voir `www/fonts`).
