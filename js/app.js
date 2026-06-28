const root = document.querySelector('#app');
let state = loadState() || freshState();
let locked = false;

function commit(mutator) {
  if (locked) return;
  locked = true;
  try { state = mutator(state) || state; saveState(state); renderApp(); }
  catch (error) { toast(error.message || 'Algo salió mal.'); }
  finally { locked = false; }
}

function toast(message) {
  const el = document.querySelector('#toast');
  el.textContent = message; el.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2600);
}

function feedback(kind = 'tap') {
  if (state.vibrationEnabled && navigator.vibrate) navigator.vibrate(kind === 'bad' ? [50,40,80] : 25);
  if (!state.soundEnabled) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = feedback.ctx ||= new AudioContext();
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.frequency.value = kind === 'bad' ? 150 : kind === 'reveal' ? 520 : 360;
  gain.gain.setValueAtTime(.045, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .12);
  osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + .13);
}

const actions = {
  go(screen) { commit(s => ({ ...s, screen, lastResult: null })); },
  selectMode(mode) { commit(s => ({ ...s, mode, screen: 'setup', lastResult: null })); },
  toggleSound() { commit(s => ({ ...s, soundEnabled: !s.soundEnabled })); },
  newGame() { commit(() => ({ ...freshState(), soundEnabled: state.soundEnabled, vibrationEnabled: state.vibrationEnabled, screen: 'mode' })); },
  continueGame() { commit(s => ({ ...s, restored: false, screen: s.pyramidCards.length ? (s.mode === 'simple' ? 'pyramid' : s.gameFinished ? 'result' : 'pyramid') : 'setup' })); },
  abandon() { if (confirm('¿Terminar y borrar la partida actual?')) { clearState(); state = freshState(); renderApp(); } },
  setup(config) {
    commit(s => {
      const normalized = config.names.map(name => name.trim());
      if (normalized.some(name => !name)) throw new Error('Todos necesitan un nombre.');
      if (new Set(normalized.map(n => n.toLocaleLowerCase())).size !== normalized.length) throw new Error('Los nombres deben ser distintos.');
      const multipliers = config.multiplierType === 'double' ? [1,2,4,8,16] : config.multiplierType === 'custom' ? config.customMultipliers : [1,2,3,4,5];
      if (multipliers.some(value => !Number.isInteger(value) || value < 1 || value > 99)) throw new Error('Los multiplicadores deben ser enteros entre 1 y 99.');
      const players = normalized.map((name, i) => ({ id: `player-${i+1}`, name, hand: [], skulls: 0, crowns: 0, powers: [], claimsMade: 0, successfulBluffs: 0, failedBluffs: 0, correctChallenges: 0, incorrectChallenges: 0 }));
      const round = dealRound(players, config.cardsPerPlayer, config.deckMode);
      Object.assign(s, config, round, { players: round.players, floorMultipliers: multipliers, screen: 'pyramid', dealIndex: round.players.length, pyramidIndex: 0, currentCard: null, highlightedValue: null, declaredThisCard: [], actionHistory: [], gameFinished: false });
      s.settings = { playersCount: players.length, deckMode: config.deckMode, tieBreak: config.tieBreak };
      if (s.powersEnabled) assignPowers(s);
      return s;
    });
  },
  handSeen() { commit(s => { s.dealIndex += 1; if (s.dealIndex >= s.players.length) s.screen = 'pyramid'; return s; }); },
  reveal() {
    commit(s => {
      if (s.activeClaim || (s.currentCard && s.mode !== 'simple')) return s;
      if (s.pyramidIndex >= 15) return s.mode === 'simple' ? s : finish(s);
      const position = s.revealOrder[s.pyramidIndex];
      const card = s.pyramidCards[position]; card.revealed = true;
      s.currentFloor = s.pyramidIndex < 5 ? 1 : s.pyramidIndex < 9 ? 2 : s.pyramidIndex < 12 ? 3 : s.pyramidIndex < 14 ? 4 : 5;
      s.currentCard = card; s.highlightedValue = card.value; s.pyramidIndex += 1; s.declaredThisCard = []; s.lastResult = null;
      if (s.mode === 'simple' && s.pyramidIndex >= 15) s.gameFinished = true;
      s.actionHistory.unshift({ message: `Carta revelada: ${card.value}${card.symbol} · Piso ${s.currentFloor}`, tone: 'neutral' });
      feedback('reveal'); return s;
    });
  },
  claim(claimantId, targetId, useDouble) { commit(s => { feedback(); return createClaim(s, claimantId, targetId, useDouble); }); },
  resolve(decision, power) { commit(s => { resolveClaim(s, decision, power); feedback(s.lastResult?.title.includes('Bluff') ? 'bad' : 'tap'); return s; }); },
  dismissResult() { commit(s => { s.lastResult = null; return s; }); },
  completeCard() { commit(s => { if (s.activeClaim) return s; s.currentCard = null; s.declaredThisCard = []; if (s.pyramidIndex >= 15) finish(s); return s; }); },
  useUtilityPower(playerId) {
    commit(s => {
      const player = s.players.find(p => p.id === playerId); const power = player?.powers.find(p => !p.used);
      if (!power || !['spy','change'].includes(power.type)) return s;
      if (!confirm(`¿Usar ${power.name}? ${power.description}.`)) return s;
      if (power.type === 'spy') {
        const count = s.players.flatMap(p => p.hand).filter(c => !c.used && c.value === s.currentCard?.value).length;
        toast(`Quedan ${count} coincidencias activas para ${s.currentCard?.value || 'esta carta'}.`);
      } else {
        const card = player.hand.find(c => !c.used); const replacement = s.deck.shift();
        if (!card || !replacement) throw new Error('No quedan cartas para el cambio.');
        Object.assign(card, replacement, { used: false }); toast('Carta cambiada y visible en la mesa.');
      }
      power.used = true; return s;
    });
  },
  quickLoad(playerId, label) { commit(s => { const p=s.players.find(x=>x.id===playerId); if(p) p.skulls += s.floorMultipliers[s.currentFloor-1]; s.actionHistory.unshift({message:`${label}: ${p?.name}`,tone:'danger'}); s.currentCard=null; if(s.pyramidIndex>=15) finish(s); return s; }); },
  restartRound() { commit(s => { const round=dealRound(s.players.map(p=>({...p,hand:[]})),s.cardsPerPlayer,s.settings.deckMode); Object.assign(s,round,{dealIndex:round.players.length,pyramidIndex:0,currentCard:null,highlightedValue:null,screen:'pyramid',actionHistory:[],gameFinished:false}); if(s.powersEnabled) assignPowers(s); return s; }); }
};

function finish(s) {
  s.gameFinished = true; s.screen = 'result'; s.currentCard = null;
  if (s.scoringEnabled) {
    const min = Math.min(...s.players.map(p => p.skulls));
    s.players.filter(p => p.skulls === min).forEach(p => p.crowns += 2);
    s.players.forEach(p => p.crowns += p.hand.filter(c => !c.used).length);
  }
  return s;
}

function renderApp() { render(root, state, actions); }
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', renderApp, { once: true });
else renderApp();
window.addEventListener('pagehide', () => saveState(state));
