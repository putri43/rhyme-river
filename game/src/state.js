// The game itself — one job: the state machine that owns every rule.
// Phases: title → howto → playing ⇄ roundEnd → victory | gameover.
// Everything here is plain data and arithmetic (no DOM, no canvas), so the
// self-test can play whole rounds in Node through these exact functions.
import { LANES, STRIKE_ZONE, TUNING } from './config.js';
import { ROUNDS, RHYMES_PER_ROUND } from './words.js';
import { createRng, range, shuffle } from './random.js';
import {
  collectEscaped, fishWidth, freshRhymeQueue, makeFish, nextSpawn,
  spawnInterval, spawnShark, spawnSpeed, updateFish,
} from './river.js';
import { createHeron, fishInReach, heronY, moveHeronToward, startStrike, updateStrike } from './heron.js';
import { nextChain, pointsFor, roundBonus, formatScore } from './scoring.js';

export function roundTimeMax(roundIndex) {
  return Math.max(TUNING.roundTimeMin, TUNING.roundTimeBase - roundIndex * 3);
}

export function createGame(seed) {
  const rng = createRng(seed);
  const decor = {
    reeds: [],
    pads: [],
    bubbles: [],
  };
  for (let i = 0; i < 26; i++) {
    decor.reeds.push({ x: range(rng, 10, 1190), top: rng() < 0.5, h: range(rng, 26, 54) });
  }
  for (let i = 0; i < 9; i++) {
    decor.pads.push({ x: range(rng, 60, 1150), y: range(rng, 180, 610), r: range(rng, 12, 26) });
  }
  for (let i = 0; i < 14; i++) {
    decor.bubbles.push({ x: range(rng, 40, 1180), y: range(rng, 170, 620), r: range(rng, 2, 5), phase: rng() * 6.28 });
  }
  return {
    seed,
    rng,
    decor,
    phase: 'title',
    paused: false,
    time: 0,
    roundIndex: 0,
    round: null,
    rhymeQueue: [],
    caughtWords: [],
    goldenSpawned: false,
    score: 0,
    hiScore: TUNING.hiScoreStart,
    chain: 1,
    feathers: TUNING.feathers,
    fish: [],
    heron: createHeron(),
    heronTargetLane: 1,
    popups: [],
    particles: [],
    banner: null,
    flash: 0,
    spawnTimer: 0.8,
    sharkTimer: 12,
    roundEndT: 0,
    deathCause: null,
    stats: { rhymesCaught: 0, bestChain: 1, goldenCaught: 0, sharksScared: 0, wrongCatches: 0, roundsCompleted: 0 },
  };
}

export function startGame(state) {
  state.score = 0;
  state.chain = 1;
  state.feathers = TUNING.feathers;
  state.stats = { rhymesCaught: 0, bestChain: 1, goldenCaught: 0, sharksScared: 0, wrongCatches: 0, roundsCompleted: 0 };
  state.deathCause = null;
  state.fish = [];
  state.popups = [];
  state.particles = [];
  startRound(state, 0);
  state.phase = 'playing';
}

export function startRound(state, i) {
  const round = ROUNDS[i];
  state.roundIndex = i;
  state.round = {
    call: round.call,
    rhymes: round.rhymes.slice(),
    golden: round.golden,
    caught: 0,
    needed: RHYMES_PER_ROUND,
    timeLeft: roundTimeMax(i),
    timeMax: roundTimeMax(i),
  };
  state.rhymeQueue = freshRhymeQueue(state.rng, i);
  state.caughtWords = [];
  state.goldenSpawned = false;
  state.fish = [];
  state.spawnTimer = 0.7;
  state.sharkTimer = 12;
  state.banner = {
    text: 'ROUND ' + (i + 1) + ' — CATCH WORDS THAT RHYME WITH',
    sub: round.call,
    t: 2.2,
  };
}

export function addPopup(state, text, x, y, color, size) {
  state.popups.push({ text, x, y, life: 1.1, color: color || '#ffffff', size: size || 26 });
}

export function addSplash(state, x, y, color, n) {
  for (let i = 0; i < (n || 14); i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = 60 + state.rng() * 160;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 90,
      life: 0.7, maxLife: 0.7,
      color: color || '#b3e5fc',
      size: 2 + state.rng() * 4,
    });
  }
}

function loseFeather(state, cause, text) {
  state.feathers -= 1;
  state.chain = 1;
  state.flash = 0.35;
  addPopup(state, text, 1080, 300, '#ff5252', 30);
  if (state.feathers <= 0) {
    state.phase = 'gameover';
    state.deathCause = cause;
  }
}

function completeRound(state) {
  const bonus = roundBonus(state.chain);
  state.score += bonus;
  state.stats.roundsCompleted += 1;
  addPopup(state, 'ROUND COMPLETE! +' + bonus, 640, 300, '#ffd54f', 40);
  state.banner = { text: 'ROUND ' + (state.roundIndex + 1) + ' COMPLETE!', sub: '+' + bonus + ' BONUS', t: 1.5 };
  state.phase = 'roundEnd';
  state.roundEndT = TUNING.roundEndPauseSeconds;
}

function timeoutRound(state) {
  loseFeather(state, 'timeout', 'TIME OUT!');
  if (state.phase === 'gameover') return;
  startRound(state, state.roundIndex);
}

// Strike the nearest fish in the heron's lane inside the strike zone —
// or, when targetFish is given (a tap on that fish), that fish itself.
// A tap must never resolve to a different fish that happens to swim
// further along the same lane. Returns what was hit:
// 'rhyme' | 'golden' | 'decoy' | 'shark' | 'miss' | 'none'.
export function strike(state, targetFish) {
  if (state.phase !== 'playing' || state.paused) return 'none';
  if (!startStrike(state.heron)) return 'none';
  let target = null;
  if (targetFish) {
    // Aimed strike: only the tapped fish, and only if it is still in the
    // river, in the heron's lane, and inside the strike zone. Anything
    // else is a whiff, never a different fish.
    const stillThere = state.fish.some((f) => f.id === targetFish.id);
    if (stillThere && !targetFish.fleeing && targetFish.lane === state.heron.lane &&
        targetFish.x >= STRIKE_ZONE.min && targetFish.x <= STRIKE_ZONE.max) {
      target = targetFish;
    }
  } else {
    target = fishInReach(state.heron, state.fish);
  }
  const hy = heronY(state.heron);
  if (!target) {
    addPopup(state, 'MISS', 1060, hy - 60, '#90a4ae', 20);
    return 'miss';
  }
  const hx = target.x + fishWidth(target.word) / 2;
  if (target.kind === 'rhyme' || target.kind === 'golden') {
    const pts = pointsFor(target.kind, state.chain);
    state.score += pts;
    state.chain = nextChain(state.chain);
    state.stats.bestChain = Math.max(state.stats.bestChain, state.chain);
    state.round.caught += 1;
    state.stats.rhymesCaught += 1;
    state.caughtWords.push(target.word);
    if (target.kind === 'golden') state.stats.goldenCaught += 1;
    addPopup(state, '+' + pts + (target.kind === 'golden' ? ' GOLDEN!' : ''), hx, hy - 70, '#ffd54f', 30);
    addSplash(state, hx, hy - 10, target.kind === 'golden' ? '#ffd54f' : '#b3e5fc', 18);
    state.fish = state.fish.filter((f) => f.id !== target.id);
    if (state.round.caught >= state.round.needed) completeRound(state);
    return target.kind;
  }
  if (target.kind === 'decoy') {
    state.stats.wrongCatches += 1;
    addPopup(state, 'NOT A RHYME!', hx, hy - 70, '#ff5252', 28);
    addSplash(state, hx, hy - 10, '#ff8a80', 10);
    state.fish = state.fish.filter((f) => f.id !== target.id);
    loseFeather(state, 'wrong', 'WRONG FISH!');
    return 'decoy';
  }
  // Shark: scaring it off pays, and it flees the river. The popup shows
  // the real points, not a stale number.
  const sharkPts = pointsFor('shark', state.chain);
  state.score += sharkPts;
  state.stats.sharksScared += 1;
  addPopup(state, 'SHARK SCARED OFF! +' + formatScore(sharkPts), hx, hy - 70, '#ffd54f', 28);
  addSplash(state, hx, hy - 10, '#b3e5fc', 22);
  target.fleeing = true;
  return 'shark';
}

export function moveHeron(state, dir) {
  state.heronTargetLane = Math.max(0, Math.min(LANES.length - 1, state.heronTargetLane + dir));
}

export function setHeronLane(state, lane) {
  state.heronTargetLane = Math.max(0, Math.min(LANES.length - 1, lane));
}

export function update(state, dt) {
  state.time += dt;
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
  for (const p of state.popups) p.life -= dt;
  state.popups = state.popups.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.banner) {
    state.banner.t -= dt;
    if (state.banner.t <= 0) state.banner = null;
  }
  updateStrike(state.heron, dt);
  if (state.phase === 'roundEnd') {
    state.roundEndT -= dt;
    if (state.roundEndT <= 0) {
      if (state.roundIndex + 1 >= ROUNDS.length) {
        state.phase = 'victory';
      } else {
        startRound(state, state.roundIndex + 1);
        state.phase = 'playing';
      }
    }
    return;
  }
  if (state.phase !== 'playing' || state.paused) return;

  moveHeronToward(state.heron, state.heronTargetLane, dt);

  state.round.timeLeft -= dt;
  if (state.round.timeLeft <= 0) {
    timeoutRound(state);
    return;
  }

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    const spawn = nextSpawn(state.rng, state);
    const lane = Math.floor(state.rng() * LANES.length);
    state.fish.push(makeFish(state.rng, spawn.word, spawn.kind, lane, spawnSpeed(state.rng, state.roundIndex)));
    state.spawnTimer = spawnInterval(state.roundIndex) * (0.8 + state.rng() * 0.4);
  }

  if (state.roundIndex + 1 >= TUNING.sharkFromRound) {
    state.sharkTimer -= dt;
    const sharkAlive = state.fish.some((f) => f.kind === 'shark');
    if (state.sharkTimer <= 0 && !sharkAlive) {
      state.fish.push(spawnShark(state.rng, state));
      state.sharkTimer = TUNING.sharkInterval;
      addPopup(state, 'SHARK INCOMING!', 640, 190, '#ff5252', 30);
    }
  }

  const reached = updateFish(state, dt);
  for (const shark of reached) {
    state.fish = state.fish.filter((f) => f.id !== shark.id);
    loseFeather(state, 'shark', 'SHARK STOLE A FEATHER!');
    if (state.phase === 'gameover') return;
  }
  collectEscaped(state);
}
