# Rapport technique — Jeu de Songo (version locale)

## 1. Fonctionnement du jeu

Le Songo est un jeu de semailles pour deux joueurs, chacun possédant une rangée de 7 cases.
Chaque case contient initialement 5 graines (70 graines au total). Les joueurs jouent à tour de rôle.

Un joueur choisit une case de son camp, prend toutes les graines, puis sème une graine par case
selon la trajectoire : droite → gauche dans son camp, puis gauche → droite dans le camp adverse,
formant ainsi une boucle. Si la case choisie contient plus de 13 graines, on effectue un tour complet
sans remplir la case d'où on s'est servi, puis la distribution continue exclusivement dans le camp
adverse depuis la gauche.

Les captures s'effectuent uniquement dans le camp adverse. Lorsque la dernière graine tombe dans une
case adverse contenant entre 1 et 3 graines (après ajout), on capture ces graines (2 à 4 au total),
et on peut capturer en chaîne les cases précédentes qui satisfont la même condition. La case 1 de
l'adversaire a une règle particulière : si la distribution s'y termine après au moins un tour complet,
on capture une seule graine.

La règle de solidarité : si l'adversaire a toutes ses cases vides, vous devez jouer un coup qui lui
apporte au moins 7 graines si c'est possible ; sinon transmettre le maximum possible. Si aucune
option ne permet d'atteindre le camp adverse, la partie s'arrête et les graines restantes reviennent
à leur propriétaire.

La partie s'arrête également si un joueur atteint 40 graines ou si moins de 10 graines restent sur le
plateau.

## 2. Principe et contraintes implémentées

- Deux tableaux `north` et `south` représentent l'état du plateau.
- `scores` enregistre les graines capturées par chaque joueur.
- Les règles spéciales (case 1, interdits de semer 1 ou 2 graines depuis la case 7, solidarité) sont
  prises en compte dans `getLegalMoves()` et `getMoveDetails()`.
- Les captures sont simulées avant d'être appliquées pour éviter des mutations invalides.

## 3. Algorithme (résumé)

1. Calculer les coups légaux (`getLegalMoves`) :
   - Si le camp adverse n'est pas vide → tous les coups non interdits sont autorisés.
   - Si le camp adverse est vide → filtrer les coups qui transmettent ≥7 graines; si aucun, choisir ceux
     qui transmettent le maximum; si aucun coup n'atteint l'adversaire, c'est la fin de la partie.
2. Lorsqu'un joueur choisit une case :
   - Simuler la distribution (`getDistributionTargets`) pour produire la séquence des cases recevant
     des graines.
   - Appliquer la distribution (décrémenter la case source puis incrémenter chaque cible).
   - Calculer les captures (`calculateCapture`) sur l'état adverse simulé ; appliquer les captures
     seulement si elles sont valides et n'entraînent pas la mise à zéro prohibée du camp adverse.
   - Mettre à jour les scores, changer le joueur courant.
3. Vérifications de fin (`checkEndConditions`) :
   - Score ≥ 40 → victoire.
   - Total graines sur plateau < 10 → collecte finale et fin.
   - Solidarité impossible → collecte finale et fin.

## 4. Organisation du code

- `index.html` : structure HTML du plateau, boutons et zones d'information.
- `style.css` : variables CSS et styles pour afficher les cases (classe `.pit`), état actif/désactivé.
- `script.js` : logique complète et commentaires explicatifs. Fonctions principales :
  - `initializeGame()`
  - `render()` / `renderRow()`
  - `getLegalMoves()`
  - `getMoveDetails()`
  - `getDistributionTargets()` / `buildFullLoopSequence()`
  - `calculateCapture()`
  - `checkEndConditions()`

## 5. Tests et validation

- Le script a été vérifié pour les erreurs de syntaxe (`node --check script.js`).
- Le projet est servi via `python -m http.server 8000` lors du développement local pour tester l'UI.

## 6. Améliorations possibles

- Ajouter des tests unitaires pour la logique pure (distribution, capture, legal moves).
- Afficher visuellement les graines et animations de semis.
- Ajouter un mode réseau local pour jouer à distance ou une IA.

---

Si tu veux, je complète le rapport en ajoutant des schémas (mermaid) expliquant la boucle de semis
et la logique de capture, ou j'instrumente la logique pour afficher un historique de coups dans l'UI.
