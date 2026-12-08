// Arctic Clash — entry point: loop, phases, buttons, and screenshot staging.
import { H, W } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stagedScene } from './shots.js';
import { createMatch, startMatch, step } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7');

let state;
let frozenTime = 0;
if (shot) {
  state = stagedScene(shot, seed);
  frozenTime = state.time;
} else {
  state = createMatch((Date.now() % 2147483647) || 7);
}
const input = createInput(canvas);

function hit(btn, x, y) {
  return x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h;
}

let last = performance.now();
let acc = 0;
const DT = 1 / 120;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) {
    if (document.hidden) {
      // Tab hidden: drop the accumulated time so the match does not jump.
      acc = 0;
    } else {
      // Buttons first: title kick-off and full-time play again.
      const click = input.consumeClick();
      if (click) {
        if (state.phase === 'title' && hit(state.startBtn, click.x, click.y)) startMatch(state);
        else if (state.phase === 'fulltime' && hit(state.playAgain, click.x, click.y)) startMatch(state);
      }
      if (input.consumeEnter()) {
        if (state.phase === 'title' || state.phase === 'fulltime') startMatch(state);
      }
      if (state.phase === 'playing') {
        acc += elapsed;
        while (acc >= DT) { step(state, input, DT); acc -= DT; }
        input.clearShoot();
      } else {
        // Idle animation on the title screen: aurora and snow keep drifting.
        state.time += elapsed;
      }
    }
    render(ctx, state, state.time);
  } else {
    // Frozen deterministic frame for screenshots.
    render(ctx, state, frozenTime);
  }
  requestAnimationFrame(frame);
}

// Keep the canvas at its native 1280×720 backing store; CSS scales it to fit.
canvas.width = W;
canvas.height = H;
requestAnimationFrame(frame);
