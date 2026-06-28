export function createClaim(state, claimantId, targetId, useDouble = false) {
  if (!state.currentCard || state.activeClaim || claimantId === targetId) throw new Error('Declaración no válida.');
  if (state.declaredThisCard.includes(claimantId)) throw new Error('Ese jugador ya declaró esta carta.');
  const claimant = state.players.find(player => player.id === claimantId);
  const matching = claimant?.hand.find(card => !card.used && card.value === state.currentCard.value);
  if (!matching && !state.bluffEnabled) throw new Error('No hay una coincidencia disponible y el bluff está desactivado.');
  const doublePower = useDouble && claimant.powers.find(power => power.type === 'double' && !power.used);
  if (doublePower) doublePower.used = true;
  state.activeClaim = {
    claimantId, targetId, pyramidCardId: state.currentCard.id,
    claimedValue: state.currentCard.value, isTruthful: Boolean(matching),
    matchingHandCardId: matching?.id || null,
    multiplier: state.floorMultipliers[state.currentFloor - 1] * (doublePower ? 2 : 1),
    usedDouble: Boolean(doublePower), status: 'pending'
  };
  claimant.claimsMade += 1;
  return state;
}

function consumeTruthCard(state, claim) {
  if (!claim.isTruthful) return;
  const card = state.players.find(p => p.id === claim.claimantId)?.hand.find(c => c.id === claim.matchingHandCardId);
  if (card) card.used = true;
}

function addHistory(state, message, tone = 'neutral') {
  state.actionHistory.unshift({ message, tone, timestamp: Date.now() });
  state.actionHistory = state.actionHistory.slice(0, 12);
}

export function resolveClaim(state, decision, powerType = '') {
  const claim = state.activeClaim;
  if (!claim) return state;
  const claimant = state.players.find(p => p.id === claim.claimantId);
  const target = state.players.find(p => p.id === claim.targetId);
  let load = claim.multiplier;
  let title = '';

  const power = target.powers.find(item => item.type === powerType && !item.used);
  if (power && ['shield','rebound','split'].includes(powerType)) {
    power.used = true;
    if (powerType === 'shield') { title = 'Carga bloqueada'; load = 0; }
    if (powerType === 'rebound') { title = 'Carga devuelta'; claimant.skulls += load; }
    if (powerType === 'split') {
      const other = state.players.find(p => p.id !== target.id && p.id !== claimant.id);
      const first = Math.ceil(load / 2); target.skulls += first;
      if (other) other.skulls += load - first;
      title = 'Carga dividida';
    }
    if (claim.isTruthful) consumeTruthCard(state, claim);
  } else if (decision === 'accept') {
    target.skulls += load;
    if (claim.isTruthful) consumeTruthCard(state, claim);
    if (!claim.isTruthful && state.scoringEnabled) { claimant.crowns += 1; claimant.successfulBluffs += 1; }
    title = 'Carga aceptada';
  } else if (decision === 'challenge' && claim.isTruthful) {
    target.skulls += load * 2;
    consumeTruthCard(state, claim);
    if (state.scoringEnabled) { target.incorrectChallenges += 1; target.skulls += 2; }
    title = 'La coincidencia era real';
  } else if (decision === 'challenge') {
    const mask = claimant.powers.find(item => item.type === 'mask' && !item.used);
    if (mask) { mask.used = true; load = Math.ceil(load / 2); }
    claimant.skulls += load;
    claimant.failedBluffs += 1;
    target.correctChallenges += 1;
    if (state.scoringEnabled) { claimant.skulls += 1; target.crowns += 1; }
    title = mask ? 'Bluff descubierto · Máscara activada' : 'Bluff descubierto';
  }

  state.declaredThisCard.push(claim.claimantId);
  claim.status = decision;
  addHistory(state, `${title}: ${claimant.name} → ${target.name}`, title.includes('Bluff') ? 'danger' : 'success');
  state.lastResult = { title, truthful: decision === 'challenge' ? claim.isTruthful : null,
    card: decision === 'challenge' && claim.isTruthful ? state.currentCard : null };
  state.activeClaim = null;
  return state;
}

export function assignPowers(state) {
  const powers = [
    ['shield','Escudo','Bloquea una carga'], ['rebound','Rebote','Devuelve una carga'],
    ['split','División','Divide una carga'], ['mask','Máscara','Reduce un bluff descubierto'],
    ['double','Doble','Duplica una carga al regalar'], ['change','Cambio','Cambia una carta sin usar'],
    ['spy','Espía','Cuenta coincidencias activas']
  ];
  state.players.forEach((player, index) => {
    const [type, name, description] = powers[index % powers.length];
    player.powers = [{ type, name, description, used: false }];
  });
  return state;
}
