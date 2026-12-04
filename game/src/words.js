// The word pools — one tiny job: the words themselves, curated by hand.
// Every rhyme below was checked by ear against its call word. The game never
// guesses whether a word rhymes: a fish is a rhyme only when its word comes
// from its round's rhyme list (or its golden word). Decoys never rhyme with
// any call word, so a decoy can never be a correct catch in any round.
export const ROUNDS = [
  { call: 'CAT', rhymes: ['HAT', 'BAT', 'RAT', 'MAT', 'FLAT', 'CHAT', 'GNAT'], golden: 'ACROBAT' },
  { call: 'DAY', rhymes: ['SAY', 'MAY', 'PAY', 'WAY', 'BAY', 'CLAY', 'SPRAY'], golden: 'HOLIDAY' },
  { call: 'STAR', rhymes: ['FAR', 'CAR', 'BAR', 'JAR', 'SCAR', 'GUITAR'], golden: 'SUPERSTAR' },
  { call: 'MOON', rhymes: ['SOON', 'NOON', 'SPOON', 'BALLOON', 'HARPOON'], golden: 'AFTERNOON' },
  { call: 'FIRE', rhymes: ['WIRE', 'TIRE', 'HIGHER', 'CHOIR', 'MIRE', 'BONFIRE'], golden: 'CAMPFIRE' },
  { call: 'RAIN', rhymes: ['PAIN', 'TRAIN', 'BRAIN', 'CHAIN', 'PLAIN'], golden: 'TERRAIN' },
  { call: 'SONG', rhymes: ['LONG', 'WRONG', 'STRONG', 'GONG', 'THRONG'], golden: 'SINGALONG' },
  { call: 'NIGHT', rhymes: ['LIGHT', 'BRIGHT', 'FLIGHT', 'RIGHT', 'KITE', 'BITE'], golden: 'MOONLIGHT' },
];

export const DECOYS = [
  'DOG', 'TABLE', 'GREEN', 'APPLE', 'RIVER', 'STONE', 'CLOUD', 'PAPER',
  'MUSIC', 'HAPPY', 'WATER', 'SUNNY', 'BREAD', 'SHOES', 'CLOCK', 'GARDEN',
];

export const SHARKS = [
  'ELEPHANT', 'UMBRELLA', 'CROCODILE', 'HELICOPTER',
  'SANDWICH', 'TORNADO', 'VOLCANO', 'PYRAMID',
];

export const RHYMES_PER_ROUND = 5;

// True when a word belongs to some round's rhyme set (regular or golden).
export function isRhymeWord(word) {
  for (const round of ROUNDS) {
    if (round.golden === word) return true;
    if (round.rhymes.indexOf(word) !== -1) return true;
  }
  return false;
}

// The pools, checked: no decoy and no shark word is ever a rhyme word.
export function validatePools() {
  const problems = [];
  for (const decoy of DECOYS) {
    if (isRhymeWord(decoy)) problems.push('decoy rhymes: ' + decoy);
  }
  for (const shark of SHARKS) {
    if (isRhymeWord(shark)) problems.push('shark rhymes: ' + shark);
  }
  for (const round of ROUNDS) {
    const all = round.rhymes.concat([round.golden]);
    if (all.length < RHYMES_PER_ROUND) {
      problems.push('round ' + round.call + ' has only ' + all.length + ' rhymes');
    }
    if (new Set(all).size !== all.length) {
      problems.push('round ' + round.call + ' has a repeated rhyme');
    }
  }
  return problems;
}
