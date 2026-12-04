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
    state.fish = [
      placeFish(state, 'THRONG', 'rhyme', 1, 1050, 96),
      placeFish(state, 'SINGALONG', 'golden', 0, 420, 70),
      placeFish(state, 'DOG', 'decoy', 0, 720, 82),
      placeFish(state, 'TABLE', 'decoy', 2, 560, 76),
      placeFish(state, 'GREEN', 'decoy', 2, 900, 88),
      placeFish(state, 'CROCODILE', 'shark', 1, 780, 52),
    ];
    state.heron.lane = 1;
    state.heron.laneFloat = 1;
    state.heronTargetLane = 1;
    state.heron.strikeT = 0.12;
    state.heron.strikeLane = 1;
    addPopup(state, '+25,000', 1105, 300, '#ffd54f', 30);
    addSplash(state, 1105, 380, '#b3e5fc', 16);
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
