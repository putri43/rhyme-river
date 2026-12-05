// The look — one job: draw the whole game on one canvas, from state alone.
// Nothing here mutates state (except nothing); the same state drawn twice
// gives the same pixels, which is what makes the staged screenshots
// reproducible. All text is real text on real shapes — no images, no network.
import { LANES, RIVER, TUNING, VIEW, FISH_COLORS, FISH_DARK } from './config.js';
import { ROUNDS } from './words.js';
import { fishWidth } from './river.js';
import { heronY } from './heron.js';
import { chainLabel, formatScore } from './scoring.js';

const FONT = "'Trebuchet MS', Verdana, sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill, stroke) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px ' + FONT;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, size, color, outline) {
  ctx.font = 'bold ' + size + 'px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = outline;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function laneY(lane) {
  return LANES[lane];
}

function fishFontSize(word) {
  if (word.length <= 5) return 22;
  if (word.length <= 7) return 19;
  return 16;
}

function drawFishBody(ctx, x, y, w, color, dark, flip) {
  const h = 44;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 4, 0);
  ctx.lineTo(-w / 2 - 20, -14);
  ctx.lineTo(-w / 2 - 20, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w / 2 - 12, -8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#102027';
  ctx.beginPath();
  ctx.arc(w / 2 - 11, -8, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFish(ctx, fish, time) {
  const w = fishWidth(fish.word);
  const bob = Math.sin(time * 2.4 + fish.wobble) * 3;
  const y = laneY(fish.lane) + bob;
  if (fish.kind === 'shark') {
    drawShark(ctx, fish, y, w);
    return;
  }
  const color = FISH_COLORS[fish.colorIndex % FISH_COLORS.length];
  const dark = FISH_DARK[fish.colorIndex % FISH_DARK.length];
  if (fish.kind === 'golden') {
    ctx.save();
    ctx.shadowColor = '#ffd54f';
    ctx.shadowBlur = 22;
    drawFishBody(ctx, fish.x + w / 2, y, w, '#ffd54f', '#f9a825', false);
    ctx.restore();
    text(ctx, '★', fish.x + w / 2 - w / 2 - 8, y - 26, 18, '#ffd54f', 'center');
  } else {
    drawFishBody(ctx, fish.x + w / 2, y, w, color, dark, false);
  }
  outlineText(ctx, fish.word, fish.x + w / 2, y + 1, fishFontSize(fish.word), '#ffffff', 'rgba(16,32,39,0.85)');
}

function drawShark(ctx, fish, y, w) {
  const big = w * 1.15;
  ctx.save();
  ctx.translate(fish.x + big / 2, y);
  ctx.fillStyle = '#78909c';
  ctx.beginPath();
  ctx.ellipse(0, 0, big / 2, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#546e7a';
  ctx.beginPath();
  ctx.moveTo(-big / 2 + 6, 0);
  ctx.lineTo(-big / 2 - 24, -18);
  ctx.lineTo(-big / 2 - 24, 18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -26);
  ctx.lineTo(8, -46);
  ctx.lineTo(20, -24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eceff1';
  ctx.beginPath();
  ctx.ellipse(6, 12, big / 2 - 14, 14, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    const tx = -big / 2 + 26 + i * 16;
    ctx.beginPath();
    ctx.moveTo(tx, 12);
    ctx.lineTo(tx + 6, 20);
    ctx.lineTo(tx + 12, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#102027';
  ctx.beginPath();
  ctx.arc(big / 2 - 16, -10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  outlineText(ctx, fish.word, fish.x + big / 2, y + 1, fishFontSize(fish.word), '#ffffff', 'rgba(16,32,39,0.9)');
}

function drawHeron(ctx, heron, time) {
  const y = heronY(heron);
  const x = heron.x;
  const strike = heron.strikeT > 0 ? 1 - heron.strikeT / TUNING.strikeAnimSeconds : 0;
  const lunge = strike * 58;
  ctx.save();
  ctx.translate(x, y);
  // Legs.
  ctx.strokeStyle = '#f9a825';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-6, 18);
  ctx.lineTo(-10, 52);
  ctx.moveTo(8, 18);
  ctx.lineTo(12, 52);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#eceff1';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 22, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b0bec5';
  ctx.beginPath();
  ctx.ellipse(-4, -4, 26, 14, -0.15, 0, Math.PI * 2);
  ctx.fill();
  // Neck: an S-curve up from the body to the head.
  ctx.strokeStyle = '#eceff1';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, -12);
  ctx.quadraticCurveTo(-34, -34, -26 - lunge * 0.4, -58);
  ctx.stroke();
  // Head + beak (lunges left on a strike).
  const hx = -26 - lunge;
  const hy = -58;
  ctx.fillStyle = '#eceff1';
  ctx.beginPath();
  ctx.ellipse(hx, hy, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f9a825';
  ctx.beginPath();
  ctx.moveTo(hx - 8, hy - 3);
  ctx.lineTo(hx - 46 - lunge * 0.5, hy + 2);
  ctx.lineTo(hx - 8, hy + 6);
  ctx.closePath();
  ctx.fill();
  // Crest feathers.
  ctx.strokeStyle = '#37474f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx + 8, hy - 6);
  ctx.lineTo(hx + 22, hy - 16);
  ctx.moveTo(hx + 6, hy - 8);
  ctx.lineTo(hx + 18, hy - 20);
  ctx.stroke();
  // Eye.
  ctx.fillStyle = '#102027';
  ctx.beginPath();
  ctx.arc(hx - 2, hy - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFeather(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = filled ? '#ffd54f' : 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = filled ? '#f9a825' : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, 16);
  ctx.stroke();
  ctx.restore();
}

function drawRiverBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, RIVER.top, 0, RIVER.bottom);
  g.addColorStop(0, '#0e7490');
  g.addColorStop(0.5, '#14919b');
  g.addColorStop(1, '#0b5e6e');
  ctx.fillStyle = g;
  ctx.fillRect(0, RIVER.top, VIEW.w, RIVER.bottom - RIVER.top);
  // Lane tints + dashed lane lines.
  for (let i = 0; i < LANES.length; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, LANES[i] - 75, VIEW.w, 150);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.moveTo(40, LANES[i] + 76);
    ctx.lineTo(1195, LANES[i] + 76);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Lily pads.
  for (const pad of state.decor.pads) {
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.arc(pad.x, pad.y, pad.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#43a047';
    ctx.beginPath();
    ctx.arc(pad.x - 4, pad.y - 4, pad.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bubbles.
  for (const b of state.decor.bubbles) {
    const bob = Math.sin(state.time * 1.2 + b.phase) * 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y + bob, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Reeds on both banks.
  for (const reed of state.decor.reeds) {
    const baseY = reed.top ? RIVER.top + 4 : RIVER.bottom - 4;
    const dir = reed.top ? 1 : -1;
    ctx.strokeStyle = '#66bb6a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(reed.x, baseY);
    ctx.quadraticCurveTo(reed.x + 6, baseY + dir * reed.h * 0.6, reed.x + 2, baseY + dir * reed.h);
    ctx.stroke();
  }
  // Banks.
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(0, RIVER.top - 6, 40, RIVER.bottom - RIVER.top + 12);
  ctx.fillStyle = '#a1887f';
  ctx.fillRect(1195, RIVER.top - 6, 85, RIVER.bottom - RIVER.top + 12);
  ctx.fillStyle = '#7cb342';
  ctx.fillRect(0, RIVER.top - 6, 40, 10);
  ctx.fillRect(1195, RIVER.top - 6, 85, 10);
  ctx.fillStyle = '#7cb342';
  ctx.fillRect(0, RIVER.bottom - 4, 40, 10);
  ctx.fillRect(1195, RIVER.bottom - 4, 85, 10);
}

function drawHUD(ctx, state) {
  panel(ctx, 12, 10, 236, 64, '#1b2a4a', '#3949ab');
  text(ctx, 'RHYME RIVER', 130, 32, 24, '#ffd54f', 'center');
  text(ctx, 'a heron word game', 130, 58, 13, '#90caf9', 'center');
  panel(ctx, 260, 10, 250, 64, '#1b2a4a', '#3949ab');
  text(ctx, 'SCORE', 276, 28, 13, '#90caf9', 'left');
  text(ctx, formatScore(state.score), 498, 34, 28, '#ffffff', 'right');
  text(ctx, state.score > state.hiScore ? '★ NEW RECORD ★' : 'HI-SCORE ' + formatScore(state.hiScore), 385, 60, 13, state.score > state.hiScore ? '#ffd54f' : '#90caf9', 'center');
  panel(ctx, 522, 10, 158, 64, '#1b2a4a', '#3949ab');
  text(ctx, 'ROUND', 601, 28, 13, '#90caf9', 'center');
  text(ctx, (state.roundIndex + 1) + ' / 8', 601, 54, 24, '#ffffff', 'center');
  panel(ctx, 692, 10, 150, 64, '#1b2a4a', '#3949ab');
  text(ctx, 'CHAIN', 767, 28, 13, '#90caf9', 'center');
  text(ctx, '×' + state.chain, 767, 54, 24, '#ffd54f', 'center');
  panel(ctx, 854, 10, 130, 64, '#1b2a4a', '#3949ab');
  text(ctx, 'FEATHERS', 919, 28, 13, '#90caf9', 'center');
  for (let i = 0; i < TUNING.feathers; i++) {
    drawFeather(ctx, 892 + i * 26, 54, i < state.feathers);
  }
  panel(ctx, 996, 10, 272, 64, '#1b2a4a', '#3949ab');
  const tl = state.round ? Math.max(0, Math.ceil(state.round.timeLeft)) : 0;
  text(ctx, 'TIME LEFT — ' + tl + 's', 1132, 28, 13, '#90caf9', 'center');
  const frac = state.round ? Math.max(0, state.round.timeLeft / state.round.timeMax) : 0;
  rr(ctx, 1016, 44, 232, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fill();
  rr(ctx, 1016, 44, 232 * frac, 16, 8);
  ctx.fillStyle = frac > 0.35 ? '#4dd0e1' : '#ff5252';
  ctx.fill();
}

function drawCallBanner(ctx, state) {
  if (!state.round) return;
  text(ctx, 'CATCH WORDS THAT RHYME WITH', 640, 108, 16, '#b3e5fc', 'center');
  outlineText(ctx, state.round.call, 640, 136, 40, '#ffd54f', 'rgba(16,32,39,0.9)');
  const done = state.round.caught;
  const need = state.round.needed;
  for (let i = 0; i < need; i++) {
    const x = 1060 + i * 30;
    ctx.fillStyle = i < done ? '#ffd54f' : 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.arc(x, 122, 11, 0, Math.PI * 2);
    ctx.fill();
    if (i < done) {
      ctx.fillStyle = '#102027';
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', x, 122);
    }
  }
  text(ctx, 'RHYMES ' + done + '/' + need, 1135, 100, 13, '#90caf9', 'center');
  text(ctx, chainLabel(state.chain), 200, 122, 15, '#ffd54f', 'center');
}

function drawBottom(ctx, state) {
  panel(ctx, 12, 652, 1256, 136, '#1b2a4a', '#3949ab');
  text(ctx, 'CAUGHT THIS ROUND', 30, 672, 13, '#90caf9', 'left');
  const caught = state.caughtWords || [];
  if (caught.length === 0) {
    text(ctx, '— none yet —', 30, 700, 16, 'rgba(255,255,255,0.45)', 'left');
  } else {
    let x = 30;
    for (const word of caught) {
      const w = 22 + word.length * 10;
      rr(ctx, x, 686, w, 26, 8);
      ctx.fillStyle = '#f9a825';
      ctx.fill();
      text(ctx, word, x + w / 2, 700, 14, '#102027', 'center');
      x += w + 8;
    }
  }
  text(ctx, 'ROUNDS', 640, 672, 13, '#90caf9', 'center');
  for (let i = 0; i < ROUNDS.length; i++) {
    const x = 500 + i * 36;
    const done = i < state.roundIndex || state.phase === 'victory';
    const current = i === state.roundIndex && state.phase !== 'victory';
    ctx.fillStyle = done ? '#ffd54f' : current ? '#4dd0e1' : 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.arc(x, 700, current ? 13 : 10, 0, Math.PI * 2);
    ctx.fill();
    if (done) {
      ctx.fillStyle = '#102027';
      ctx.font = 'bold 12px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', x, 700);
    }
  }
  text(ctx, 'Catch ONLY words that rhyme with the call. A wrong catch costs a feather. Scare the shark off — don\'t let it reach you.', 640, 740, 15, '#b3e5fc', 'center', 'normal');
  text(ctx, '↑ ↓ move heron · SPACE strike · H how to · P pause', 640, 768, 13, '#78909c', 'center', 'normal');
  drawButton(ctx, { x: 1000, y: 686, w: 120, h: 40, label: 'HOW TO', primary: false });
  drawButton(ctx, { x: 1130, y: 686, w: 120, h: 40, label: 'PAUSE', primary: false });
}

function drawButton(ctx, b) {
  panel(ctx, b.x, b.y, b.w, b.h, b.primary ? '#f9a825' : '#283593', b.primary ? '#ffd54f' : '#5c6bc0');
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 18, b.primary ? '#102027' : '#ffffff', 'center');
}

function drawPopups(ctx, state) {
  for (const p of state.popups) {
    const rise = (1 - p.life / 1.1) * 46;
    ctx.globalAlpha = Math.min(1, p.life / 0.4);
    // Popups are centered on their anchor, and anchors sit at the right
    // bank (up to x=1255) — a long line would run off the canvas. Clamp
    // the center so the whole line stays on screen.
    ctx.font = 'bold ' + p.size + 'px ' + FONT;
    const w = ctx.measureText(p.text).width;
    const cx = Math.max(w / 2 + 10, Math.min(VIEW.w - w / 2 - 10, p.x));
    outlineText(ctx, p.text, cx, p.y - rise, p.size, p.color, 'rgba(16,32,39,0.9)');
    ctx.globalAlpha = 1;
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const a = Math.min(1, state.banner.t / 0.5);
  ctx.globalAlpha = a;
  outlineText(ctx, state.banner.text, 640, 330, 40, '#ffd54f', 'rgba(16,32,39,0.9)');
  if (state.banner.sub) outlineText(ctx, state.banner.sub, 640, 378, 56, '#ffffff', 'rgba(16,32,39,0.9)');
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(11,20,40,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'RHYME RIVER', 640, 250, 84, '#ffd54f', 'center');
  text(ctx, 'Catch the rhyme. Dodge the shark.', 640, 320, 28, '#ffffff', 'center');
  text(ctx, 'You play by EAR — the word you catch must SOUND like the call, not look like it.', 640, 366, 20, '#b3e5fc', 'center', 'normal');
  text(ctx, 'A heron. A river full of word-fish. One call word. Five rhymes to catch.', 640, 400, 18, '#90caf9', 'center', 'normal');
  drawButton(ctx, { x: 510, y: 460, w: 260, h: 64, label: '▶  PLAY', primary: true });
  drawButton(ctx, { x: 510, y: 544, w: 260, h: 56, label: 'HOW TO PLAY', primary: false });
  text(ctx, 'HI-SCORE ' + formatScore(state.hiScore), 640, 650, 18, '#90caf9', 'center');
}

function drawHowto(ctx, state) {
  ctx.fillStyle = 'rgba(11,20,40,0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 190, 90, 900, 600, '#16233f', '#3949ab');
  text(ctx, 'HOW TO PLAY', 640, 140, 40, '#ffd54f', 'center');
  const lines = [
    ['1', 'The call word is at the top. Catch ONLY fish whose word RHYMES with it.'],
    ['2', 'LIGHT rhymes with NIGHT. KITE does too. DOG does not — that costs a feather.'],
    ['3', 'Move the heron with ↑ ↓ (or W / S), strike with SPACE (or click a fish).'],
    ['4', 'Golden rhymes pay ×3. Chain rhymes in a row and every catch pays more.'],
    ['5', 'The shark is a long word that does not rhyme. Strike it to scare it off (+500)'],
    ['   ', '— if it reaches the heron, it steals a feather.'],
    ['6', 'Catch 5 rhymes to finish the round. 8 rounds. 3 feathers. Beat the hi-score.'],
  ];
  let y = 200;
  for (const [num, line] of lines) {
    text(ctx, num, 250, y, 22, '#ffd54f', 'center');
    text(ctx, line, 280, y, 20, '#ffffff', 'left', 'normal');
    y += 42;
  }
  text(ctx, 'The twist: you play by EAR — sound, not spelling.', 640, y + 18, 20, '#b3e5fc', 'center', 'normal');
  drawButton(ctx, { x: 510, y: 600, w: 260, h: 56, label: 'GOT IT — PLAY', primary: true });
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(11,20,40,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 290, 150, 700, 470, '#16233f', '#e53935');
  text(ctx, 'THE RIVER WON', 640, 210, 44, '#ff5252', 'center');
  text(ctx, 'WHY YOU SANK', 640, 262, 22, '#ffd54f', 'center');
  const causes = {
    wrong: 'Your last feather went to a fish that did not rhyme.',
    shark: 'The shark reached the heron and stole your last feather.',
    timeout: 'Time ran out on ROUND ' + (state.roundIndex + 1) + ' (' + (state.round ? state.round.call : '') + ').',
  };
  text(ctx, causes[state.deathCause] || 'The river was faster than you.', 640, 306, 20, '#ffffff', 'center', 'normal');
  const s = state.stats;
  text(ctx, 'SCORE  ' + formatScore(state.score), 640, 366, 28, '#ffffff', 'center');
  text(ctx, 'Rhymes caught ' + s.rhymesCaught + '   ·   Best chain ×' + s.bestChain + '   ·   Golden ' + s.goldenCaught + '   ·   Sharks scared ' + s.sharksScared + '   ·   Rounds ' + s.roundsCompleted + '/8', 640, 410, 18, '#b3e5fc', 'center', 'normal');
  text(ctx, 'Rounds completed: ' + s.roundsCompleted + ' of 8 — the river keeps the rest.', 640, 448, 18, '#90caf9', 'center', 'normal');
  drawButton(ctx, { x: 510, y: 500, w: 260, h: 56, label: '↻  PLAY AGAIN', primary: true });
}

function drawVictory(ctx, state) {
  ctx.fillStyle = 'rgba(11,20,40,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 240, 120, 800, 540, '#16233f', '#ffd54f');
  text(ctx, 'RHYME MASTER!', 640, 180, 52, '#ffd54f', 'center');
  text(ctx, 'ALL 8 ROUNDS COMPLETE', 640, 232, 22, '#ffffff', 'center');
  text(ctx, formatScore(state.score), 640, 300, 56, '#ffd54f', 'center');
  text(ctx, 'SCORE', 640, 340, 14, '#90caf9', 'center');
  let x = 320;
  for (const round of ROUNDS) {
    const w = 30 + round.call.length * 11;
    rr(ctx, x, 380, w, 30, 9);
    ctx.fillStyle = '#f9a825';
    ctx.fill();
    text(ctx, round.call, x + w / 2, 396, 16, '#102027', 'center');
    x += w + 10;
  }
  const s = state.stats;
  text(ctx, 'Rhymes caught ' + s.rhymesCaught + '   ·   Best chain ×' + s.bestChain + '   ·   Golden ' + s.goldenCaught + '   ·   Sharks scared ' + s.sharksScared, 640, 450, 18, '#b3e5fc', 'center', 'normal');
  text(ctx, 'Every call word, caught by ear. The river is yours.', 640, 488, 18, '#90caf9', 'center', 'normal');
  drawButton(ctx, { x: 510, y: 530, w: 260, h: 56, label: '↻  PLAY AGAIN', primary: true });
}

export function hitButtons(state) {
  if (state.paused && (state.phase === 'playing' || state.phase === 'roundEnd')) {
    return [{ id: 'resume', x: 510, y: 440, w: 260, h: 56 }];
  }
  if (state.phase === 'title') {
    return [
      { id: 'play', x: 510, y: 460, w: 260, h: 64 },
      { id: 'howto', x: 510, y: 544, w: 260, h: 56 },
    ];
  }
  if (state.phase === 'howto') {
    return [{ id: 'play', x: 510, y: 600, w: 260, h: 56 }];
  }
  if (state.phase === 'gameover' || state.phase === 'victory') {
    return [{ id: 'play', x: 510, y: state.phase === 'victory' ? 530 : 500, w: 260, h: 56 }];
  }
  if (state.phase === 'playing' || state.phase === 'roundEnd') {
    return [
      { id: 'howto', x: 1000, y: 686, w: 120, h: 40 },
      { id: 'pause', x: 1130, y: 686, w: 120, h: 40 },
    ];
  }
  return [];
}

export function draw(ctx, state) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, RIVER.top);
  sky.addColorStop(0, '#1a2340');
  sky.addColorStop(1, '#2c4a7c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, RIVER.top);
  drawRiverBackground(ctx, state);
  if (state.phase === 'title') {
    // A few decorative fish drift behind the title, kept to the edges so
    // they never collide with the title text in the middle.
    const demo = [
      { word: 'LIGHT', kind: 'rhyme', lane: 0, x: 120, colorIndex: 1, wobble: 0 },
      { word: 'BRIGHT', kind: 'rhyme', lane: 2, x: 980, colorIndex: 3, wobble: 1 },
      { word: 'DOG', kind: 'decoy', lane: 1, x: 130, colorIndex: 0, wobble: 2 },
    ];
    for (const f of demo) drawFish(ctx, f, state.time);
    drawHeron(ctx, state.heron, state.time);
    drawHUD(ctx, { ...state, round: { timeLeft: 60, timeMax: 60 }, roundIndex: 0, chain: 1, feathers: 3, score: 0 });
    drawTitle(ctx, state);
    return;
  }
  // Fish stay in the water — the heron strikes from the bank, so fish that
  // swim into the strike zone are clipped at the bank edge.
  ctx.save();
  ctx.beginPath();
  ctx.rect(40, RIVER.top, 1155, RIVER.bottom - RIVER.top);
  ctx.clip();
  for (const fish of state.fish) drawFish(ctx, fish, state.time);
  ctx.restore();
  drawHeron(ctx, state.heron, state.time);
  drawHUD(ctx, state);
  if (state.round) drawCallBanner(ctx, state);
  drawBottom(ctx, state);
  drawParticles(ctx, state);
  drawPopups(ctx, state);
  drawBanner(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(11,20,40,0.6)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    text(ctx, 'PAUSED', 640, 380, 56, '#ffffff', 'center');
    drawButton(ctx, { x: 510, y: 440, w: 260, h: 56, label: '▶  RESUME', primary: true });
  }
  if (state.flash > 0) {
    ctx.fillStyle = 'rgba(255,40,40,' + (state.flash * 0.55).toFixed(3) + ')';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (state.phase === 'howto') drawHowto(ctx, state);
  if (state.phase === 'gameover') drawGameOver(ctx, state);
  if (state.phase === 'victory') drawVictory(ctx, state);
}
