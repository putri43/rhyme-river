// RHYME RIVER self-test (Node): plays the pure-logic modules through their
// exact rules — no browser, no canvas. Run: node test.mjs
import { ROUNDS, DECOYS, SHARKS, RHYMES_PER_ROUND, validatePools, isRhymeWord } from './game/src/words.js';
import { pointsFor, roundBonus, formatScore, chainLabel } from './game/src/scoring.js';
import { createRng, shuffle } from './game/src/random.js';
import { makeFish, freshRhymeQueue, nextSpawn, spawnShark, updateFish, collectEscaped, fishWidth } from './game/src/river.js';
import { createHeron, moveHeronToward, fishInReach, heronY } from './game/src/heron.js';
import { createGame, startGame, startRound, update, strike, moveHeron, roundTimeMax } from './game/src/state.js';
import { buildShot, SHOT_NAMES } from './game/src/shots.js';

let pass = 0;
let fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); }
}

// ---- words: every rhyme really rhymes (by ear-checked ending), no decoy/shark ever rhymes
// Sound endings, not spellings: the game plays by ear. HIGHER and CHOIR
// rhyme with FIRE, KITE and BITE rhyme with NIGHT — same sound, different
// letters. That is the twist, so the check is by sound family.
const SOUND = {
  CAT: ['AT'], DAY: ['AY'], STAR: ['AR'], MOON: ['OON'],
  FIRE: ['IRE', 'IGHER', 'OIR'], RAIN: ['AIN'], SONG: ['ONG'],
  NIGHT: ['IGHT', 'ITE'],
};
for (const round of ROUNDS) {
  for (const w of round.rhymes) {
    check('rhyme ' + w + ' sounds like ' + round.call,
      SOUND[round.call].some((ending) => w.endsWith(ending)));
  }
  check('golden ' + round.golden + ' sounds like ' + round.call,
    SOUND[round.call].some((ending) => round.golden.endsWith(ending)));
}
check('validatePools clean', validatePools().length === 0, validatePools());
for (const d of DECOYS) check('decoy ' + d + ' never a rhyme', !isRhymeWord(d));
for (const s of SHARKS) check('shark ' + s + ' never a rhyme', !isRhymeWord(s));
check('8 rounds', ROUNDS.length === 8);
check('5 rhymes per round', RHYMES_PER_ROUND === 5);

// ---- scoring (×50 scale: a real game lands in the 7-digit arcade range)
check('rhyme x1 = 5000', pointsFor('rhyme', 1) === 5000);
check('rhyme x5 = 25000', pointsFor('rhyme', 5) === 25000);
check('golden x3 = 45000', pointsFor('golden', 3) === 45000);
check('shark = 25000', pointsFor('shark', 1) === 25000);
check('round bonus x4 = 100000', roundBonus(4) === 100000);
check('format 1456700', formatScore(1456700) === '1,456,700');
check('chain label', chainLabel(4) === 'CHAIN ×4 → +20000 / RHYME');

// ---- rng determinism
const a = createRng(42); const b = createRng(42);
check('same seed same stream', a() === b() && a() === b());
const g1 = createGame(7); const g2 = createGame(7);
check('same seed same decor', JSON.stringify(g1.decor) === JSON.stringify(g2.decor));
check('different seed different decor', JSON.stringify(createGame(7).decor) !== JSON.stringify(createGame(8).decor));

// ---- a full round, played by the rules
const s = createGame(99);
check('starts at title', s.phase === 'title');
startGame(s);
check('playing after start', s.phase === 'playing');
check('round 1 call CAT', s.round.call === 'CAT');
check('3 feathers', s.feathers === 3);
check('chain 1', s.chain === 1);
check('timer 60s', s.round.timeLeft === 60);

function putFish(state, word, kind, lane, x) {
  const f = makeFish(state.rng, word, kind, lane, 0);
  f.x = x;
  state.fish.push(f);
  return f;
}
// Rhyme catch: +5000, chain 2, caught 1.
putFish(s, 'HAT', 'rhyme', 1, 1050);
check('strike rhyme', strike(s) === 'rhyme');
check('score 5000 after rhyme', s.score === 5000);
check('chain 2 after rhyme', s.chain === 2);
check('caught 1', s.round.caught === 1);
check('caughtWords has HAT', s.caughtWords.indexOf('HAT') !== -1);
// A strike takes 0.18 s to play out; the next strike needs the time to pass.
update(s, 0.25);
// Decoy catch: feather -1, chain reset.
putFish(s, 'DOG', 'decoy', 1, 1050);
check('strike decoy', strike(s) === 'decoy');
check('feathers 2 after decoy', s.feathers === 2);
check('chain reset to 1', s.chain === 1);
update(s, 0.25);
// Shark strike: +25000, shark flees.
const shark = putFish(s, 'CROCODILE', 'shark', 1, 1050);
check('strike shark', strike(s) === 'shark');
check('score 30000 after shark', s.score === 30000);
check('shark flees', shark.fleeing === true);
update(s, 0.25);
// Miss: nothing in reach.
check('strike miss', strike(s) === 'miss');
update(s, 0.25);
// Finish the round: 4 more rhymes, then roundEnd with bonus.
// BAT +5000 (chain 1→2), RAT +10000, MAT +15000, FLAT +20000, bonus 25000×5 = 125000.
for (const w of ['BAT', 'RAT', 'MAT', 'FLAT']) { putFish(s, w, 'rhyme', 1, 1050); strike(s); update(s, 0.25); }
check('round complete -> roundEnd', s.phase === 'roundEnd', s.phase);
check('round bonus paid', s.score === 30000 + 5000 + 10000 + 15000 + 20000 + 125000, s.score);
update(s, 2.0);
check('round 2 starts', s.phase === 'playing' && s.roundIndex === 1 && s.round.call === 'DAY', { phase: s.phase, round: s.roundIndex });

// ---- timeout costs a feather and retries the round
s.round.timeLeft = 0.01;
update(s, 0.05);
check('timeout retries same round', s.phase === 'playing' && s.roundIndex === 1, { phase: s.phase, round: s.roundIndex });
check('timeout costs a feather', s.feathers === 1);

// ---- game over by wrong catch
update(s, 0.25);
putFish(s, 'DOG', 'decoy', 1, 1050);
check('last feather -> gameover', strike(s) === 'decoy' && s.phase === 'gameover');
check('death cause wrong', s.deathCause === 'wrong');

// ---- victory: 8 rounds, one rhyme at a time
const v = createGame(5);
startGame(v);
for (let r = 0; r < 8; r++) {
  v.round.caught = 4;
  putFish(v, v.round.rhymes[0], 'rhyme', 1, 1050);
  strike(v);
  check('round ' + (r + 1) + ' ends', v.phase === 'roundEnd' || v.phase === 'victory', v.phase);
  update(v, 2.0);
}
check('victory after 8 rounds', v.phase === 'victory', v.phase);
check('8 rounds completed', v.stats.roundsCompleted === 8);

// ---- fish movement + escaped rhyme returns to the queue
const m = createGame(3);
startGame(m);
const f1 = putFish(m, 'HAT', 'rhyme', 0, 100);
f1.speed = 120;
update(m, 1.0);
check('fish swims right', f1.x > 100, f1.x);
const esc = putFish(m, 'BAT', 'rhyme', 2, 1350);
const qBefore = m.rhymeQueue.length;
update(m, 0.1);
check('escaped rhyme re-queued', m.rhymeQueue.indexOf('BAT') !== -1 && m.rhymeQueue.length === qBefore + 1);
check('escaped fish gone', m.fish.indexOf(esc) === -1);

// ---- heron moves between lanes, strike zone finds the nearest in-lane fish
const h = createHeron();
check('heron starts lane 1', h.lane === 1);
moveHeronToward(h, 0, 1.0);
check('heron reaches lane 0', h.lane === 0 && h.laneFloat === 0);
check('heron y is lane 0', heronY(h) === 232);
const fishes = [makeFish(createRng(1), 'DOG', 'decoy', 0, 0), makeFish(createRng(1), 'HAT', 'rhyme', 0, 0)];
fishes[0].x = 900; fishes[1].x = 1080;
check('in-reach picks nearest in zone', fishInReach(h, fishes) === fishes[1]);
fishes[1].x = 500;
check('nothing in reach off-zone', fishInReach(h, fishes) === null);

// ---- spawn logic: rhymes owed, golden once, decoys otherwise
const sp = createGame(11);
startGame(sp);
const queue = freshRhymeQueue(sp.rng, 0);
check('rhyme queue has 7', queue.length === 7);
let sawRhyme = false, sawDecoy = false;
for (let i = 0; i < 40; i++) {
  const nxt = nextSpawn(sp.rng, sp);
  if (nxt.kind === 'rhyme') sawRhyme = true;
  if (nxt.kind === 'decoy') sawDecoy = true;
}
check('spawner yields rhymes and decoys', sawRhyme && sawDecoy);
const sh = spawnShark(sp.rng, sp);
check('shark spawns off-screen left', sh.kind === 'shark' && sh.x < 0);
check('fish width grows with word', fishWidth('ACROBAT') > fishWidth('HAT'));
check('round time shrinks', roundTimeMax(0) === 60 && roundTimeMax(7) === 40);

// ---- staged shots: every fish on screen is a word the game itself would serve
check('5 shots defined', SHOT_NAMES.length === 5);
for (const name of SHOT_NAMES) {
  const shot = buildShot(name);
  check('shot ' + name + ' builds', !!shot && !!shot.phase);
  if (shot.round) {
    for (const fish of shot.fish) {
      if (fish.kind === 'rhyme' || fish.kind === 'golden') {
        check('shot ' + name + ': ' + fish.word + ' is a real rhyme of ' + shot.round.call,
          shot.round.rhymes.indexOf(fish.word) !== -1 || shot.round.golden === fish.word);
      }
      if (fish.kind === 'decoy') check('shot ' + name + ': decoy ' + fish.word + ' never rhymes', !isRhymeWord(fish.word));
      if (fish.kind === 'shark') check('shot ' + name + ': shark ' + fish.word + ' is a shark word', SHARKS.indexOf(fish.word) !== -1);
    }
  }
}
const cover = buildShot('late');
check('cover is late round 7/8 SONG', cover.roundIndex === 6 && cover.round.call === 'SONG');
check('cover score is 7 digits', String(cover.score).length === 7, cover.score);
check('cover score beats hi-score', cover.score > cover.hiScore);
check('cover heron mid-strike', cover.heron.strikeT > 0);
check('cover chain x5', cover.chain === 5);
check('cover has a shark closing in', cover.fish.some((f) => f.kind === 'shark'));
check('cover has a golden rhyme', cover.fish.some((f) => f.kind === 'golden'));
check('cover timer 14s', cover.round.timeLeft === 14);
const win = buildShot('win');
check('win shot is victory', win.phase === 'victory');
check('win shot shows all 8 rounds', win.stats.roundsCompleted === 8);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail === 0 ? 0 : 1);
