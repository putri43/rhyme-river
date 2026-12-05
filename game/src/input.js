// Input — one job: turn keys and pointer taps into game actions.
// Keyboard: ↑/↓ (or W/S) move the heron, SPACE strikes, H how-to, P pause,
// R restart. Pointer: tap a fish to move to its lane and strike it; tap a
// lane to move there. Buttons are hit-tested from render.js, so the drawn
// button and the clickable button can never drift apart.
import { LANES, RIVER, STRIKE_ZONE } from './config.js';
import { fishWidth } from './river.js';
import { fishInReach } from './heron.js';
import { moveHeron, setHeronLane, strike } from './state.js';
import { hitButtons } from './render.js';

// The autopilot plays by the same rules as a human: it moves toward the
// most advanced rhyme, and only strikes when the nearest fish in reach is a
// rhyme, a golden rhyme, or a shark. A decoy sitting closer blocks the
// strike — exactly the timing skill the game tests. Used for ?shot= and
// ?auto=1 demos, never for scoring.
export function autopilot(state) {
  if (state.phase !== 'playing' || state.paused) return;
  let target = null;
  for (const f of state.fish) {
    if (f.kind !== 'rhyme' && f.kind !== 'golden') continue;
    if (!target || f.x > target.x) target = f;
  }
  if (target) setHeronLane(state, target.lane);
  if (state.heron.laneFloat !== state.heronTargetLane) return;
  const inReach = fishInReach(state.heron, state.fish);
  if (inReach && inReach.kind !== 'decoy') strike(state);
}

export function attachInput(canvas, state, handlers) {
  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const laneFromY = (y) => {
    if (y < LANES[0] + 80) return 0;
    if (y < LANES[1] + 80) return 1;
    return 2;
  };

  const onButton = (x, y) => {
    for (const b of hitButtons(state)) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
    }
    return null;
  };

  const onPointer = (e) => {
    const { x, y } = toCanvas(e);
    const button = onButton(x, y);
    if (button) {
      if (button === 'play') handlers.onPlay();
      if (button === 'howto') handlers.onHowto();
      if (button === 'pause') handlers.onPause();
      if (button === 'resume') handlers.onResume();
      return;
    }
    if (state.phase !== 'playing' || state.paused) return;
    if (y < RIVER.top || y > RIVER.bottom) return;
    // Tap a fish: move to its lane; strike THAT fish if already there and
    // it is inside the strike zone. The fish nearest the tap point wins,
    // so a tap on a rhyme never strikes a decoy swimming further along
    // the same lane. A tap on a fish still out of reach only moves.
    let tapped = null;
    let tappedD = Infinity;
    for (const f of state.fish) {
      const w = fishWidth(f.word);
      if (x >= f.x - 10 && x <= f.x + w + 10 && Math.abs(y - LANES[f.lane]) < 50) {
        const d = Math.hypot(x - (f.x + w / 2), y - LANES[f.lane]);
        if (d < tappedD) {
          tappedD = d;
          tapped = f;
        }
      }
    }
    if (tapped) {
      const alreadyThere = state.heron.lane === tapped.lane;
      setHeronLane(state, tapped.lane);
      if (alreadyThere && !tapped.fleeing &&
          tapped.x >= STRIKE_ZONE.min && tapped.x <= STRIKE_ZONE.max) {
        strike(state, tapped);
      }
      return;
    }
    setHeronLane(state, laneFromY(y));
  };

  canvas.addEventListener('pointerdown', onPointer);

  const onKey = (e) => {
    if (e.repeat) return;
    const k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') {
      moveHeron(state, -1);
      e.preventDefault();
    } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
      moveHeron(state, 1);
      e.preventDefault();
    } else if (k === ' ' || k === 'Enter') {
      if (state.phase === 'playing' && !state.paused) strike(state);
      else if (state.phase === 'title' || state.phase === 'gameover' || state.phase === 'victory' || state.phase === 'howto') handlers.onPlay();
      e.preventDefault();
    } else if (k === 'h' || k === 'H') {
      handlers.onHowto();
    } else if (k === 'p' || k === 'P') {
      if (state.phase === 'playing') handlers.onPause();
    } else if (k === 'r' || k === 'R') {
      if (state.phase === 'playing' || state.phase === 'gameover' || state.phase === 'victory') handlers.onRestart();
    }
  };
  window.addEventListener('keydown', onKey);

  return () => {
    canvas.removeEventListener('pointerdown', onPointer);
    window.removeEventListener('keydown', onKey);
  };
}
