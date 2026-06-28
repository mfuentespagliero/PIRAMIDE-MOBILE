const VALUES = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const SUITS = [
  ['hearts','♥','red'], ['diamonds','♦','red'], ['clubs','♣','dark'], ['spades','♠','dark']
];

export function requiredDecks(players, handSize, choice = 'auto') {
  const needed = players * handSize + 15;
  if (choice === 'one' && needed > 52) return { count: 1, valid: false, needed };
  return { count: choice === 'two' || needed > 52 ? 2 : 1, valid: true, needed };
}

export function createDeck(count = 1) {
  const cards = [];
  for (let deck = 1; deck <= count; deck += 1) {
    for (const value of VALUES) for (const [suit, symbol, color] of SUITS) {
      cards.push({ id: `d${deck}-${value}-${suit}`, value, suit, symbol, color, used: false });
    }
  }
  return cards;
}

export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function dealRound(players, handSize, deckMode) {
  const info = requiredDecks(players.length, handSize, deckMode);
  if (!info.valid) throw new Error(`Se necesitan ${info.needed} cartas. Elige Automática o Dos barajas.`);
  const deck = shuffle(createDeck(info.count));
  let cursor = 0;
  const nextPlayers = players.map(player => ({
    ...player, hand: deck.slice(cursor, cursor += handSize).map(card => ({ ...card })),
    skulls: 0, crowns: 0, powers: [], claimsMade: 0, successfulBluffs: 0,
    failedBluffs: 0, correctChallenges: 0, incorrectChallenges: 0
  }));
  const pyramidCards = deck.slice(cursor, cursor + 15).map((card, index) => ({
    ...card, id: `pyramid-${index}`, revealed: false
  }));
  return { players: nextPlayers, pyramidCards, deck: deck.slice(cursor + 15), deckCount: info.count };
}
