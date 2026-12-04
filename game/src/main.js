// The entry point — one job: own the canvas, the clock, and the wiring.
// The game advances on a fixed 1/60 s timestep, so a round plays the same
// on any machine. ?shot=title|howto|play|late|win draws one staged state
// once, for screenshots. ?auto=1 lets the autopilot play, for demos.
// Hi-score lives in localStorage; nothing else leaves the browser.
import { TUNING, VIEW } from './config.js';
import { createGame, startGame, update } from './state.js';
import { draw } from './render.js';
import { attachInput, autopilot } from './input.js';
import { buildShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const auto = params.get('auto') === '1';

const HI_KEY = 'rhyme-river-hiscore';

function loadHiScore() {
  try {
    const raw = localStorage.getItem(HI_KEY);
    const n = raw === null ? NaN : parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : TUNING.hiScoreStart;
  } catch (e) {
    return TUNING.hiScoreStart;
  }
}

function saveHiScore(n) {
  try {
    localStorage.setItem(HI_KEY, String(n));
  } catch (e) {
    // Private mode or no storage — the score just doesn't persist.
  }
}

let state;
let howtoReturn = 'title';

const handlers = {
  onPlay() {
    if (state.phase === 'title' || state.phase === 'gameover' || state.phase === 'victory') {
      startGame(state);
    } else if (state.phase === 'howto') {
      if (howtoReturn === 'playing') state.phase = 'playing';
      else startGame(state);
    }
  },
  onHowto() {
    if (state.phase === 'title') {
      howtoReturn = 'title';
      state.phase = 'howto';
    } else if (state.phase === 'playing') {
      howtoReturn = 'playing';
      state.phase = 'howto';
    } else if (state.phase === 'howto') {
      handlers.onPlay();
    }
  },
  onPause() {
    if (state.phase === 'playing') state.paused = !state.paused;
  },
  onResume() {
    state.paused = false;
  },
  onRestart() {
    startGame(state);
  },
};

if (shotName) {
  // One staged frame, drawn once — the screenshot harness reads this.
  state = buildShot(shotName);
  draw(ctx, state);
  window.RHYME_RIVER = { state, shot: shotName };
} else {
  state = createGame((Date.now() % 90000) + 1000);
  state.hiScore = loadHiScore();
  attachInput(canvas, state, handlers);
  window.RHYME_RIVER = { state };
  // ?auto=1 is the demo/autopilot mode: the game starts itself, and the
  // autopilot plays it, so a headless run shows real play, not the title.
  if (auto) startGame(state);

  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      update(state, STEP);
      acc -= STEP;
    }
    if (auto) autopilot(state);
    if (state.score > state.hiScore) {
      state.hiScore = state.score;
      saveHiScore(state.hiScore);
    }
    draw(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
