/*
  script.js - logique du jeu de Songo (version locale)

  - Le plateau est représenté par deux tableaux `game.north` et `game.south`,
    chacun contenant 7 entiers représentant le nombre de graines par case.
  - `game.scores` contient les graines capturées pour chaque joueur.
  - `game.current` indique le joueur courant : 'south' ou 'north'.

  Les fonctions clés :
  - `initializeGame()` : initialise l'état de la partie.
  - `render()` et `renderRow()` : mettent à jour l'UI.
  - `getLegalMoves()` : calcule les coups autorisés selon la solidarité et les interdits.
  - `getMoveDetails()` et `getDistributionTargets()` : simulent la distribution des graines.
  - `applyMove()` : applique un coup (distribution + capture + changement de joueur).
  - `calculateCapture()` : calcule et applique les captures selon les règles décrites.

  Remarques :
  - Les indexes des cases vont de 0 à 6 en mémoire (0 = case la plus à gauche pour Nord,
    et case la plus à droite logique pour Sud). `getPitNumber()` permet d'afficher le numéro
    de case visible pour l'utilisateur.

  Les commentaires ci-dessous expliquent chaque fonction et variant importante.
*/

const northRow = document.getElementById('north-row');
const southRow = document.getElementById('south-row');
const currentPlayerLabel = document.getElementById('current-player');
const gameMessage = document.getElementById('game-message');
const northScoreLabel = document.getElementById('north-score');
const southScoreLabel = document.getElementById('south-score');
const newGameButton = document.getElementById('new-game-button');

const players = {
  south: { label: 'Sud', other: 'north' },
  north: { label: 'Nord', other: 'south' },
};

let game = null;

function initializeGame() {
  game = {
    north: Array(7).fill(5),
    south: Array(7).fill(5),
    scores: { north: 0, south: 0 },
    current: 'south',
    ended: false,
    lastAction: null,
  };
  render();
}

// Initialise une nouvelle partie : remet les scores et le plateau à l'état de départ.
// Appelée au chargement et via le bouton "Nouvelle partie".

function render() {
  northScoreLabel.textContent = game.scores.north;
  southScoreLabel.textContent = game.scores.south;
  currentPlayerLabel.textContent = players[game.current].label;
  const legal = getLegalMoves(game.current);

  renderRow('north');
  renderRow('south');

  if (game.ended) {
    gameMessage.textContent = game.message || 'La partie est terminée.';
  } else if (legal.forcedEnd) {
    gameMessage.textContent = 'Solidarité impossible : la partie se termine.';
  } else if (legal.mustDeliverSeven) {
    gameMessage.textContent = 'Camp adverse vide : choisis un coup qui apporte au moins 7 graines à ton adversaire.';
  } else if (legal.onlyMax) {
    gameMessage.textContent = 'Camp adverse vide : choisis le coup qui transmet le maximum de graines possible.';
  } else {
    gameMessage.textContent = 'Clique sur une case de ton camp pour jouer.';
  }
}

// Met à jour l'affichage : scores, plateau, messages d'état et disponibilité des coups.

// renderRow(player)
// Met à jour l'affichage d'une rangée (`north` ou `south`).
// Pour chaque case, crée un bouton affichant le numéro et le nombre de graines,
// marque les cases non jouables (`disabled`) selon le joueur courant et les règles,
// et associe l'événement de clic qui déclenchera `applyMove`.
function renderRow(player) {
  const rowElement = player === 'north' ? northRow : southRow;
  rowElement.innerHTML = '';
  const pits = game[player];
  const legal = getLegalMoves(game.current);
  const allowed = legal.moves.map((move) => `${move.player}-${move.index}`);

  pits.forEach((count, index) => {
    const pitButton = document.createElement('button');
    pitButton.type = 'button';
    pitButton.className = 'pit';
    const pitNumber = getPitNumber(player, index);
    pitButton.innerHTML = `<small>Case ${pitNumber}</small><strong>${count}</strong>`;
    pitButton.dataset.player = player;
    pitButton.dataset.index = index;

    const isOwnTurn = game.current === player;
    const identifier = `${player}-${index}`;
    const isLegal = allowed.includes(identifier);

    if (!isOwnTurn || count === 0 || !isLegal || game.ended) {
      pitButton.classList.add('disabled');
      pitButton.disabled = true;
    }

    if (isOwnTurn && isLegal && !game.ended) {
      pitButton.classList.add('active');
    }

    pitButton.addEventListener('click', onPitClick);
    rowElement.appendChild(pitButton);
  });
}

// getPitNumber(player, index)
// Retourne le numéro humainement lisible d'une case.
// - Pour `north`, l'index 0 correspond à la case 1 (la plus à gauche visible).
// - Pour `south`, l'index 0 correspond à la case visible 7 (la plus à droite),
//   d'où la transformation `7 - index` pour l'affichage.
function getPitNumber(player, index) {
  if (player === 'north') {
    return index + 1;
  }
  return 7 - index;
}

// onPitClick(event)
// Handler attaché aux boutons de case. Récupère le joueur et l'index depuis
// les attributs `data-*` et appelle `applyMove` si la partie est en cours et si
// c'est bien au joueur courant de jouer.
function onPitClick(event) {
  const player = event.currentTarget.dataset.player;
  const index = Number(event.currentTarget.dataset.index);
  if (game.ended || player !== game.current) return;
  applyMove(player, index);
}

// applyMove(player, index)
// Applique le coup choisi par `player` depuis la case `index`.
// Étapes :
// 1) Vérifier que le coup est légal selon `getLegalMoves()`.
// 2) Vérifier les interdits (case 7 produisant 1 ou 2 graines chez l'adversaire),
//    sauf si `allowForcedPit7` autorise le coup dans le cadre de la solidarité.
// 3) Vider la case source et distribuer une graine dans chaque case cible (ordre déterminé
//    par `getDistributionTargets`).
// 4) Calculer les captures potentielles via `calculateCapture()` et mettre à jour les scores
//    uniquement si la capture est valide (ne vide pas illégalement le camp adverse).
// 5) Passer le tour à l'adversaire et vérifier les conditions de fin de partie.
function applyMove(player, index) {
  const move = getMoveDetails(player, index, true);
  if (!move || move.count === 0) return;
  const legal = getLegalMoves(player);
  const canPlay = legal.moves.some((m) => m.index === index && m.player === player);
  if (!canPlay) {
    game.message = 'Ce coup ne respecte pas les règles actuelles, choisis un autre coup.';
    render();
    return;
  }

  if (move.forbidden && !legal.allowForcedPit7) {
    game.message = 'Ce coup est interdit sauf si aucune autre option n’existe.';
    render();
    return;
  }

  // Vider la case source
  game[player][index] = 0;

  // Distribuer les graines selon la séquence calculée
  move.targets.forEach((target) => {
    game[target.player][target.index] += 1;
  });

  // Calcul des captures éventuelles (simulées et appliquées par calculateCapture)
  let captureTotal = 0;
  if (move.canCapture && !move.emptyOpponentAfterSowing) {
    const capture = calculateCapture(player, move);
    captureTotal = capture.total;
    game[player].lastCapture = capture;
    game.scores[player] += capture.total;
  }

  // Changement de joueur
  game.current = players[player].other;
  game.lastAction = {
    player,
    index,
    count: move.count,
    deliveredToOpponent: move.deliveredToOpponent,
    fullLoop: move.fullLoop,
    captureTotal,
  };

  // Vérifier si la partie doit s'arrêter
  checkEndConditions();
  render();
}

function getMoveDetails(player, index, forApply = false) {
  const seeds = game[player][index];
  if (seeds === 0) return null;

  const opponent = players[player].other;
  const isPit7 = index === 0;
  const allTargets = getDistributionTargets(player, index, seeds);
  const targets = allTargets.targets;
  const fullLoop = allTargets.fullLoop;
  const deliveredToOpponent = targets.filter((target) => target.player === opponent).length;
  const emptyOpponentAfter = willEmptyOpponentAfterSowing(player, index, targets);

  
  const forbidden = isPit7 && deliveredToOpponent > 0 && deliveredToOpponent <= 2;
  
  const canCapture = Boolean(targets.length) && targets[targets.length - 1].player === opponent && !emptyOpponentAfter;
  
  return {
    player,
    index,
    count: seeds,
    targets,
    fullLoop,
    deliveredToOpponent,
    forbidden,
    canCapture,
    emptyOpponentAfterSowing: emptyOpponentAfter,
  };
}

// getMoveDetails(player, index)
// Simule un coup sans l'appliquer et renvoie un objet décrivant :
// - `count` : nombre de graines prises dans la case source
// - `targets` : liste ordonnée des cases qui recevront une graine (player,index)
// - `fullLoop` : si la distribution a dépassé 13 graines (cas spécial)
// - `deliveredToOpponent` : nombre de graines qui iront chez l'adversaire
// - `forbidden` : si le coup est normalement interdit (case 7 qui sème 1 ou 2 graines chez l'adversaire)
// - `canCapture` : si la dernière graine tombe dans le camp adverse (potentiel de capture)
// - `emptyOpponentAfterSowing` : si, après simulation, le camp adverse devient vide
// Cette fonction est utilisée par `getLegalMoves()` pour filtrer les coups possibles
// et par `applyMove()` pour effectuer la distribution réelle.


function getDistributionTargets(player, sourceIndex, seeds) {
  const opponent = players[player].other;
  const fullLoopTargets = buildFullLoopSequence(player, sourceIndex);
  const basicTargets = fullLoopTargets.slice(0, Math.min(seeds, fullLoopTargets.length));
  if (seeds <= 13) {
    return { targets: basicTargets, fullLoop: false };
  }

  const remainder = seeds - 13;
  const opponentPositions = Array.from({ length: 7 }, (_, idx) => ({ player: opponent, index: idx }));
  const extraTargets = Array.from({ length: remainder }, (_, idx) => opponentPositions[idx % opponentPositions.length]);
  return { targets: fullLoopTargets.concat(extraTargets), fullLoop: true };
}

// getDistributionTargets : retourne la liste ordonnée des trous qui recevront
// une graine lors de la distribution à partir d'une case source.
// - si seeds <= 13, la distribution suit la séquence standard (pas de tour complet répété)
// - si seeds > 13, la mécanique décrit un tour complet plus une distribution continue
//   exclusivement dans le camp adverse selon la règle spécifique décrite.

function buildFullLoopSequence(player, sourceIndex) {
  const opponent = players[player].other;
  const ownBefore = [];
  for (let i = sourceIndex - 1; i >= 0; i -= 1) {
    ownBefore.push({ player, index: i });
  }
  const opponentAll = Array.from({ length: 7 }, (_, idx) => ({ player: opponent, index: idx }));
  const ownAfter = [];
  for (let i = 6; i > sourceIndex; i -= 1) {
    ownAfter.push({ player, index: i });
  }
  return [...ownBefore, ...opponentAll, ...ownAfter];
}

function willEmptyOpponentAfterSowing(player, sourceIndex, targets) {
  const opponent = players[player].other;
  const opponentCopy = game[opponent].slice();
  targets.forEach((target) => {
    if (target.player === opponent) {
      opponentCopy[target.index] += 1;
    }
  });
  const opponentSum = opponentCopy.reduce((sum, value) => sum + value, 0);
  return opponentSum === 0;
}

// willEmptyOpponentAfterSowing(player, sourceIndex, targets)
// Vérifie si, après une distribution simulée (liste `targets`), le total des graines
// dans le camp adverse serait nul. Ceci sert à empêcher des captures qui videraient
// illégalement le camp adverse (règle d'interdiction de vider le camp adverse).


function calculateCapture(player, move) {
  const opponent = players[player].other;
  const lastTarget = move.targets[move.targets.length - 1];
  const opponentPits = game[opponent].slice();
  let captureTotal = 0;
  const capturedPositions = [];

  if (lastTarget.player !== opponent) {
    return { total: 0, positions: [] };
  }

  const lastIndex = lastTarget.index;
  const lastCount = opponentPits[lastIndex];

  if (lastIndex === 0 && move.fullLoop) {
    if (lastCount >= 1) {
      captureTotal += 1;
      opponentPits[0] -= 1;
      capturedPositions.push({ player: opponent, index: 0, amount: 1 });
    }
  } else if (lastIndex !== 0 && lastCount >= 2 && lastCount <= 4) {
    let pos = lastIndex;
    while (pos >= 0) {
      const count = opponentPits[pos];
      if (count >= 2 && count <= 4) {
        captureTotal += count;
        opponentPits[pos] = 0;
        capturedPositions.push({ player: opponent, index: pos });
        pos -= 1;
      } else {
        break;
      }
    }
  }

  const opponentRemaining = opponentPits.reduce((sum, value) => sum + value, 0);
  if (opponentRemaining === 0) {
    return { total: 0, positions: [] };
  }

  if (captureTotal > 0) {
    capturedPositions.forEach(({ index, amount }) => {
      game[opponent][index] -= amount;
    });
  }

  return { total: captureTotal, positions: capturedPositions };
}

// calculateCapture(player, move)
// Calcule et applique les captures dans le camp adverse selon la règle :
// - Si la dernière graine tombe dans la case adverse n°1 après au moins un tour complet,
//   seule la dernière graine (1) peut être prise.
// - Sinon, si la dernière graine tombe dans une case adverse contenant 2 à 4 graines
//   (après ajout), on capture ces graines et on peut continuer en chaîne vers la gauche
//   tant que les cases précédentes contiennent 2 à 4 graines.
// La fonction simule d'abord les états sur une copie, vérifie si le camp adverse
// resterait non vide, puis applique réellement la soustraction des graines capturées
// sur `game[opponent]`.


function getLegalMoves(player) {
  const opponent = players[player].other;
  const moves = [];
  const allIndices = Array.from({ length: 7 }, (_, idx) => idx);
  const opponentEmpty = game[opponent].every((value) => value === 0);

  for (const index of allIndices) {
    const seeds = game[player][index];
    if (seeds === 0) continue;
    const simulated = getMoveDetails(player, index);
    if (!simulated) continue;
    if (simulated.forbidden && !opponentEmpty) continue;
    moves.push({ player, index, delivered: simulated.deliveredToOpponent, forbidden: simulated.forbidden, seeds });
  }

  if (moves.length === 0) {
    return { moves: [], forcedEnd: opponentEmpty, mustDeliverSeven: false, onlyMax: false, allowForcedPit7: false };
  }

  if (!opponentEmpty) {
    return { moves, forcedEnd: false, mustDeliverSeven: false, onlyMax: false, allowForcedPit7: false };
  }

  const sevenPlus = moves.filter((move) => move.delivered >= 7);
  if (sevenPlus.length > 0) {
    const filtered = sevenPlus.filter((move) => !move.forbidden);
    return { moves: filtered.length ? filtered : sevenPlus, forcedEnd: false, mustDeliverSeven: true, onlyMax: false, allowForcedPit7: false };
  }

  const maxDelivered = Math.max(...moves.map((move) => move.delivered));
  const bestMoves = moves.filter((move) => move.delivered === maxDelivered);
  const hasForced = bestMoves.some((move) => move.forbidden);
  return {
    moves: bestMoves,
    forcedEnd: false,
    mustDeliverSeven: false,
    onlyMax: true,
    allowForcedPit7: hasForced || bestMoves.every((move) => move.forbidden),
  };
}

// getLegalMoves(player)
// Retourne les coups légaux pour `player` en tenant compte :
// - des cases vides dans le camp adverse (règle de solidarité),
// - de l'interdiction de semer 1 ou 2 graines depuis la case 7 chez l'adversaire,
// - du besoin de transmettre au moins 7 graines si possible quand l'adversaire est vide.
// La valeur retournée contient :
// - `moves` : liste des coups autorisés (objets {player,index,delivered,forbidden,seeds})
// - indicateurs `forcedEnd`, `mustDeliverSeven`, `onlyMax`, et `allowForcedPit7`.


function checkEndConditions() {
  const totalSeeds = [...game.north, ...game.south].reduce((sum, value) => sum + value, 0);
  if (game.scores.south >= 40 || game.scores.north >= 40) {
    game.ended = true;
    game.message = `${players[game.current].label} a atteint 40 graines. Partie terminée.`;
    return;
  }

  if (totalSeeds < 10) {
    collectRemainingSeeds();
    game.ended = true;
    game.message = 'Moins de 10 graines sur le plateau : les graines restantes reviennent à leur propriétaire.';
    return;
  }

  const nextPlayer = game.current;
  const legal = getLegalMoves(nextPlayer);
  if (legal.forcedEnd && !legal.moves.length) {
    collectRemainingSeeds();
    game.ended = true;
    game.message = 'Solidarité impossible : la partie se termine et les graines restantes sont conservées par chaque propriétaire.';
  }
}

// checkEndConditions()
// Vérifie les différentes conditions de fin de partie et effectue la collecte finale
// des graines si nécessaire :
// - un joueur atteint 40 graines → fin immédiate
// - moins de 10 graines sur le plateau → collecte et fin
// - solidarité impossible (aucun coup n'atteint l'adversaire) → collecte et fin


function collectRemainingSeeds() {
  const northRemaining = game.north.reduce((sum, value) => sum + value, 0);
  const southRemaining = game.south.reduce((sum, value) => sum + value, 0);
  game.scores.north += northRemaining;
  game.scores.south += southRemaining;
  game.north.fill(0);
  game.south.fill(0);
}

// collectRemainingSeeds()
// Récupère les graines restantes sur le plateau et les attribue aux propriétaires
// (utilisée lors de la fin de partie selon les règles).

newGameButton.addEventListener('click', initializeGame);

initializeGame();
