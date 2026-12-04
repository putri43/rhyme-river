// Autopilot endurance run: play the real game (state machine + autopilot)
// for 3 minutes of game time and report what happened. Run: node auto-sim.mjs
import { createGame, startGame, update } from './game/src/state.js';
import { autopilot } from './game/src/input.js';

const state = createGame(20261204);
startGame(state);
const STEP = 1 / 60;
let seconds = 0;
let lastRound = 0;
const totalSteps = 60 * 60 * 3;
for (let i = 0; i < totalSteps; i++) {
  autopilot(state);
  update(state, STEP);
  seconds = (i + 1) / 60;
  if (state.roundIndex !== lastRound) {
    console.log(`t=${seconds.toFixed(0)}s round ${lastRound + 1} -> ${state.roundIndex + 1}, score ${state.score}, feathers ${state.feathers}`);
    lastRound = state.roundIndex;
  }
  if (state.phase === 'gameover' || state.phase === 'victory') {
    console.log(`t=${seconds.toFixed(0)}s phase=${state.phase} score=${state.score} rounds=${state.stats.roundsCompleted} rhymes=${state.stats.rhymesCaught} golden=${state.stats.goldenCaught} sharks=${state.stats.sharksScared} wrong=${state.stats.wrongCatches}`);
    break;
  }
}
console.log(`final: phase=${state.phase} score=${state.score} round=${state.roundIndex + 1} feathers=${state.feathers} stats=${JSON.stringify(state.stats)}`);
