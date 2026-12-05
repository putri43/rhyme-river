// Staging — one job: build the exact game states the screenshots show.
// Every shot is built from a fixed seed and fixed numbers, so the same shot
// drawn twice is pixel-identical. No real play happens here: the states are
// assembled directly (startGame for the live rules, then the numbers that
// make the moment worth photographing are set by hand).
import { TUNING } from './config.js';
import { makeFish } from './river.js';
import { addPopup, addSplash, createGame, startGame } from './state.js';

export const SHOT_NAMES = ['title', 'howto', 'play', 'late', 'win'];

export function describeShot(name) {
  const desc = {
    title: 'Title screen — the river, the heron, and the promise.',
    howto: 'How to play — the rules, in one panel.',
    play: 'Mid-game, ROUND 4/8 MOON, 2/5 rhymes, CHAIN ×3, SCORE 812,300.',
    late: 'Late game, ROUND 7/8 SONG, 4/5 rhymes, CHAIN ×5, SCORE 1,456,700, 14s left, shark CROCODILE closing in — the heron strikes.',
    win: 'Victory — RHYME MASTER, all 8 rounds, SCORE 1,789,400, the full call-word gallery.',
  };
  return desc[name] || name;
}

function placeFish(state, word, kind, lane, x, speed) {
  const fish = makeFish(state.rng, word, kind, lane, speed || 60);
  fish.x = x;
  return fish;
}

export function buildShot(name) {
  const state = createGame(20261204);
  state.time = 3.0;
  if (name === 'title') {
    state.phase = 'title';
    return state;
  }
  startGame(state);
  if (name === 'howto') {
    state.phase = 'howto';
    state.howtoReturn = 'title';
    return state;
  }
  if (name === 'play') {
    state.roundIndex = 3;
    state.banner = null;
    state.round = { call: 'MOON', rhymes: ['SOON', 'NOON', 'SPOON', 'BALLOON', 'HARPOON'], golden: 'AFTERNOON', caught: 2, needed: 5, timeLeft: 38, timeMax: 51 };
    state.score = 764800;
    state.chain = 3;
    state.feathers = 3;
    state.caughtWords = ['SOON', 'SPOON'];
    state.stats.rhymesCaught = 11;
    state.stats.bestChain = 3;
    state.fish = [
      placeFish(state, 'NOON', 'rhyme', 1, 620, 72),
      placeFish(state, 'WATER', 'decoy', 0, 800, 66),
      placeFish(state, 'BALLOON', 'rhyme', 2, 400, 78),
      placeFish(state, 'AFTERNOON', 'golden', 1, 180, 58),
    ];
    state.heron.lane = 1;
    state.heron.laneFloat = 1;
    state.heronTargetLane = 1;
    return state;
  }
  if (name === 'late') {
    state.roundIndex = 6;
    state.banner = null;
    state.round = { call: 'SONG', rhymes: ['LONG', 'WRONG', 'STRONG', 'GONG', 'THRONG'], golden: 'SINGALONG', caught: 4, needed: 5, timeLeft: 14, timeMax: 45 };
    state.score = 1456700;
    state.chain = 5;
    state.feathers = 3;
    state.caughtWords = ['LONG', 'WRONG', 'STRONG', 'GONG'];
    state.stats.rhymesCaught = 33;
    state.stats.bestChain = 5;
    state.stats.goldenCaught = 5;
    state.stats.sharksScared = 3;
    state.stats.roundsCompleted = 6;
    // v5 cover re-stage: 11 fish (was 6) across all three lanes so no
    // stretch of river reads empty; the golden SINGALONG is moved into
    // the heron's strike zone so the strike visibly lands on it, and the
    // shark sits in the heron's lane, closing in, under a red countdown.
    state.fish = [
      placeFish(state, 'RIVER', 'decoy', 0, 110, 66),
      placeFish(state, 'APPLE', 'decoy', 0, 400, 72),
      placeFish(state, 'CLOUD', 'decoy', 0, 700, 78),
      placeFish(state, 'STONE', 'decoy', 0, 990, 84),
      placeFish(state, 'PAPER', 'decoy', 1, 280, 68),
      placeFish(state, 'GREEN', 'decoy', 1, 560, 76),
      placeFish(state, 'CROCODILE', 'shark', 1, 800, 52),
      placeFish(state, 'SINGALONG', 'golden', 1, 1018, 70),
      placeFish(state, 'DOG', 'decoy', 2, 180, 82),
      placeFish(state, 'THRONG', 'rhyme', 2, 620, 88),
      placeFish(state, 'TABLE', 'decoy', 2, 940, 76),
    ];
    state.heron.lane = 1;
    state.heron.laneFloat = 1;
    state.heronTargetLane = 1;
    state.heron.strikeT = 0.09;
    state.heron.strikeLane = 1;
    addPopup(state, '+75,000 GOLDEN!', 1100, 300, '#ffd54f', 30);
    // A static frame freezes a splash at its spawn point, so spread the
    // burst across three offsets around the catch to read as an impact.
    addSplash(state, 1085, 368, '#ffd54f', 10);
    addSplash(state, 1115, 368, '#ffd54f', 10);
    addSplash(state, 1100, 396, '#ffd54f', 10);
    addPopup(state, 'SHARK! REACHES HERON IN 3s', 640, 330, '#ff5252', 40);
    for (const b of [
      { x: 150, y: 300, r: 3, phase: 0.5 }, { x: 320, y: 480, r: 4, phase: 1.2 },
      { x: 520, y: 260, r: 3, phase: 2.0 }, { x: 680, y: 520, r: 4, phase: 2.8 },
      { x: 880, y: 280, r: 3, phase: 3.5 }, { x: 1050, y: 500, r: 4, phase: 4.2 },
      { x: 240, y: 600, r: 3, phase: 5.0 }, { x: 460, y: 580, r: 4, phase: 0.9 },
      { x: 760, y: 600, r: 3, phase: 1.7 }, { x: 1150, y: 280, r: 4, phase: 2.5 },
    ]) state.decor.bubbles.push(b);
    return state;
  }
  if (name === 'win') {
    state.roundIndex = 7;
    state.banner = null;
    // The final round, finished: NIGHT 5/5, so the banner behind the panel
    // reads as a completed round, not an untouched one.
    state.round = { call: 'NIGHT', rhymes: ['LIGHT', 'BRIGHT', 'FLIGHT', 'RIGHT', 'KITE'], golden: 'MOONLIGHT', caught: 5, needed: 5, timeLeft: 60, timeMax: 60 };
    state.caughtWords = ['LIGHT', 'BRIGHT', 'FLIGHT', 'RIGHT', 'KITE'];
    state.score = 1789400;
    state.chain = 5;
    state.feathers = 2;
    state.stats = { rhymesCaught: 40, bestChain: 5, goldenCaught: 6, sharksScared: 4, wrongCatches: 1, roundsCompleted: 8 };
    state.phase = 'victory';
    const colors = ['#ffd54f', '#4dd0e1', '#ff8a80', '#a5d6a7', '#ce93d8'];
    for (let i = 0; i < 46; i++) {
      state.particles.push({
        x: state.rng() * 1280,
        y: state.rng() * 500,
        vx: (state.rng() - 0.5) * 20,
        vy: 0,
        life: 0.9,
        maxLife: 0.9,
        color: colors[i % colors.length],
        size: 3 + state.rng() * 4,
      });
    }
    return state;
  }
  return state;
}
