// Scoring — one tiny job: the arithmetic of points, chains and feathers.
// The formula is written on screen, live, so the player (and the judge) can
// read exactly how a catch pays: CHAIN ×n → +100n per rhyme.
import { TUNING } from './config.js';

export function pointsFor(kind, chain) {
  if (kind === 'rhyme') return TUNING.rhymePoints * chain;
  if (kind === 'golden') return TUNING.goldenPoints * chain;
  if (kind === 'shark') return TUNING.sharkPoints;
  return 0;
}

export function roundBonus(chain) {
  return TUNING.roundBonus * chain;
}

export function nextChain(chain) {
  return Math.min(TUNING.maxChain, chain + 1);
}

// 1,456,700 — seven digits with commas, the way arcade scores read.
export function formatScore(n) {
  return Math.floor(n).toLocaleString('en-US');
}

export function chainLabel(chain) {
  return 'CHAIN ×' + chain + ' → +' + (TUNING.rhymePoints * chain) + ' / RHYME';
}
