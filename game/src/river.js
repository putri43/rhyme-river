// The river's fish — one tiny job: the things that swim, and how they move.
// A fish is plain data: { id, word, kind, lane, x, speed, color, dark, wobble,
// golden, fleeing }. No DOM here: update() steps plain objects forward, so the
// self-test can run a whole river in Node.
import { LANES, TUNING } from './config.js';
import { DECOYS, ROUNDS, SHARKS } from './words.js';
import { pick, range, shuffle } from './random.js';

let nextId = 1;

export function fishWidth(word) {
  return 46 + word.length * 13;
}

export function makeFish(rng, word, kind, lane, speed) {
  const colorIndex = Math.floor(rng() * 7);
  return {
    id: nextId++,
    word,
    kind,
    lane,
    x: -fishWidth(word) - range(rng, 0, 120),
    speed,
    colorIndex,
    wobble: rng() * Math.PI * 2,
    fleeing: false,
    caught: false,
  };
}

// The words this round still owes the player, shuffled. An escaped rhyme is
// pushed back here, so a round can always be finished — nothing is lost
// forever when a fish swims past the heron.
export function freshRhymeQueue(rng, roundIndex) {
  return shuffle(rng, ROUNDS[roundIndex].rhymes.slice());
}

export function spawnSpeed(rng, roundIndex) {
  const base = TUNING.fishSpeedBase + roundIndex * TUNING.fishSpeedPerRound;
  return base * range(rng, 0.85, 1.2);
}

export function spawnInterval(roundIndex) {
  const t = TUNING.spawnIntervalBase - roundIndex * 0.05;
  return Math.max(TUNING.spawnIntervalMin, t);
}

// Decide what swims in next: a rhyme the round still owes (about half the
// time while any are owed), else a decoy. The golden rhyme swims in once,
// on its own flag, never twice.
export function nextSpawn(rng, state) {
  const owed = state.rhymeQueue.length > 0;
  if (owed && rng() < 0.45) {
    const word = state.rhymeQueue.shift();
    return { word, kind: 'rhyme' };
  }
  if (!state.goldenSpawned && state.time > 5 && rng() < 0.12) {
    state.goldenSpawned = true;
    return { word: ROUNDS[state.roundIndex].golden, kind: 'golden' };
  }
  return { word: pick(rng, DECOYS), kind: 'decoy' };
}

export function spawnShark(rng, state) {
  const word = pick(rng, SHARKS);
  const lane = Math.floor(rng() * LANES.length);
  const shark = makeFish(rng, word, 'shark', lane, TUNING.sharkSpeed);
  shark.x = -fishWidth(word) - 40;
  return shark;
}

// Step every fish forward. A fleeing shark swims backwards, fast, off screen.
// Returns the fish that reached the heron (sharks only — the heron is the
// only thing a fish can reach; rhymes and decoys just swim past).
export function updateFish(state, dt) {
  const reached = [];
  for (const fish of state.fish) {
    fish.wobble += dt * 3;
    if (fish.fleeing) {
      fish.x -= 420 * dt;
    } else {
      fish.x += fish.speed * dt;
    }
    if (fish.kind === 'shark' && !fish.fleeing && fish.x > 1180) {
      reached.push(fish);
    }
  }
  // Only the left edge is filtered here: a fleeing shark swims off-screen
  // left. Fish that swim past the heron on the right are collectEscaped's
  // job — an escaped rhyme must go back to the queue, not vanish.
  state.fish = state.fish.filter((f) => f.x > -420);
  return reached;
}

// Fish that swam past the heron without being caught. A rhyme that escapes
// is owed again — it goes back to the queue so the round stays finishable.
export function collectEscaped(state) {
  const escaped = [];
  state.fish = state.fish.filter((fish) => {
    if (fish.x > 1300 && !fish.fleeing) {
      escaped.push(fish);
      return false;
    }
    return true;
  });
  for (const fish of escaped) {
    if (fish.kind === 'rhyme') state.rhymeQueue.push(fish.word);
    if (fish.kind === 'golden') state.goldenSpawned = false;
  }
  return escaped;
}
