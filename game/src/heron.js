// The heron — one tiny job: the bird on the bank, and its strike.
// The heron stands at the right bank and slides between three lanes. A strike
// is a quick lunge (0.18 s) at the nearest fish inside the strike zone; the
// resolution of what was hit lives in state.js, this file only moves the bird.
import { HERON_X, LANES, STRIKE_ZONE, TUNING } from './config.js';

export function createHeron() {
  return {
    lane: 1,
    laneFloat: 1,
    x: HERON_X,
    strikeT: 0,
    strikeLane: 1,
    whiff: false,
  };
}

// Slide toward a lane. Returns true once the heron is settled in that lane.
export function moveHeronToward(heron, lane, dt) {
  const target = lane;
  const speed = 6.5;
  if (heron.laneFloat < target) {
    heron.laneFloat = Math.min(target, heron.laneFloat + speed * dt);
  } else if (heron.laneFloat > target) {
    heron.laneFloat = Math.max(target, heron.laneFloat - speed * dt);
  }
  heron.lane = Math.round(heron.laneFloat);
  return heron.laneFloat === target;
}

export function heronY(heron) {
  const a = LANES[Math.floor(heron.laneFloat)];
  const b = LANES[Math.min(LANES.length - 1, Math.ceil(heron.laneFloat))];
  const f = heron.laneFloat - Math.floor(heron.laneFloat);
  return a + (b - a) * f;
}

export function startStrike(heron) {
  if (heron.strikeT > 0) return false;
  heron.strikeT = TUNING.strikeAnimSeconds;
  heron.strikeLane = heron.lane;
  return true;
}

export function updateStrike(heron, dt) {
  if (heron.strikeT > 0) heron.strikeT = Math.max(0, heron.strikeT - dt);
}

// The nearest fish in the heron's lane inside the strike zone, if any.
export function fishInReach(heron, fish) {
  let best = null;
  let bestX = -Infinity;
  for (const f of fish) {
    if (f.lane !== heron.lane || f.fleeing) continue;
    if (f.x < STRIKE_ZONE.min || f.x > STRIKE_ZONE.max) continue;
    if (f.x > bestX) {
      bestX = f.x;
      best = f;
    }
  }
  return best;
}
