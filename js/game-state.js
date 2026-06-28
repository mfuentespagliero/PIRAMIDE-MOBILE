export const STORAGE_KEY = 'piramide-game-v2';

export const defaultState = {
  version: 2,
  screen: 'home', mode: 'classic', players: [], deck: [], pyramidCards: [],
  revealOrder: [10, 11, 12, 13, 14, 6, 7, 8, 9, 3, 4, 5, 1, 2, 0],
  pyramidIndex: 0, currentFloor: 1, multiplierType: 'balanced',
  floorMultipliers: [1, 2, 3, 4, 5], cardsPerPlayer: 4,
  bluffEnabled: true, powersEnabled: false, scoringEnabled: true,
  currentCard: null, activeClaim: null, declaredThisCard: [], activeRule: null,
  actionHistory: [], gameFinished: false, soundEnabled: true, vibrationEnabled: true,
  dealIndex: 0, restored: false,
  settings: { playersCount: 4, deckMode: 'auto', tieBreak: 'split' }
};

// El estado solo contiene datos JSON; esta copia funciona también en navegadores
// móviles anteriores que todavía no implementan structuredClone().
export const freshState = () => JSON.parse(JSON.stringify(defaultState));

export function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { console.warn(error); }
}

export function loadState() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!value || value.version !== 2 || !Array.isArray(value.players)) return null;
    return { ...freshState(), ...value, screen: 'home', restored: true, activeClaim: null };
  } catch { localStorage.removeItem(STORAGE_KEY); return null; }
}

export function clearState() { localStorage.removeItem(STORAGE_KEY); }
