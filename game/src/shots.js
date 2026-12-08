// Staged, deterministic scenes for screenshots: ?shot=start|play|action|end.
// Each scene is built with the game's own world factory, then posed explicitly so
// every required element (pitch, goals, teams, ball, scoreboard, clock, a match
// that can end) is visible and readable in one frozen frame.
import { GOAL_CY, RINK } from './config.js';
import { createMatch, resetKickoff } from './world.js';

function place(state, team, idx, x, y, vx = 0, vy = 0, face = 0) {
  const p = state.players.find((q) => q.team === team && state.players.indexOf(q) % 4 === idx);
  p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.face = face;
}

export function stagedScene(shot, seed) {
  const state = createMatch(seed);
  const cx = (RINK.left + RINK.right) / 2;
  if (shot === 'start') {
    state.phase = 'title';
    state.clock = 120; state.scoreF = 0; state.scoreE = 0;
    resetKickoff(state, null);
    // Park the ball just below the title text so the cover shows it clearly.
    state.ball.x = cx; state.ball.y = GOAL_CY + 84;
    state.time = 0.6;
    return state;
  }
  if (shot === 'play') {
    state.phase = 'playing';
    state.clock = 85; state.scoreF = 1; state.scoreE = 0; state.time = 35;
    // Mid-match: FROST pressing up the right side, EMBER tracking back.
    place(state, 'F', 0, RINK.left + 60, GOAL_CY, 0, 0, 0);
    place(state, 'F', 1, 560, 300, 40, 10, 0.2);
    place(state, 'F', 2, 760, 250, 60, -20, 0.1);
    place(state, 'F', 3, 880, 420, 120, 30, 0.3);
    place(state, 'E', 0, RINK.right - 60, GOAL_CY, 0, 0, Math.PI);
    place(state, 'E', 1, 700, 470, -50, 0, Math.PI);
    place(state, 'E', 2, 830, 330, -70, 20, Math.PI);
    place(state, 'E', 3, 950, 250, -60, -10, Math.PI);
    state.ball.x = 930; state.ball.y = 400; state.ball.vx = 150; state.ball.vy = 40;
    state.controlled = 3;
    return state;
  }
  if (shot === 'action') {
    state.phase = 'playing';
    state.clock = 47; state.scoreF = 1; state.scoreE = 1; state.time = 73;
    // A rising shot is a stride from the EMBER goal; the keeper dives across it.
    place(state, 'F', 3, 950, 372, 230, -20, -0.08);
    place(state, 'F', 2, 760, 300, 90, 0, 0);
    place(state, 'F', 1, 540, 480, 30, 0, 0);
    place(state, 'F', 0, RINK.left + 60, GOAL_CY, 0, 0, 0);
    place(state, 'E', 0, RINK.right - 46, GOAL_CY - 52, -40, -160, Math.PI);
    place(state, 'E', 1, 1030, 480, -80, 30, Math.PI);
    place(state, 'E', 2, 980, 240, -50, -20, Math.PI);
    place(state, 'E', 3, 820, 440, -90, 10, Math.PI);
    state.ball.x = 1096; state.ball.y = 352; state.ball.vx = 560; state.ball.vy = -70;
    state.trail = [
      { x: 1052, y: 358, life: 0.26 }, { x: 1016, y: 363, life: 0.2 },
      { x: 984, y: 368, life: 0.14 }, { x: 958, y: 371, life: 0.08 },
    ];
    state.controlled = 3;
    return state;
  }
  // end: the final whistle has gone, full-time panel over the frozen rink.
  state.phase = 'fulltime';
  state.clock = 0; state.scoreF = 2; state.scoreE = 1; state.time = 120;
  resetKickoff(state, null);
  place(state, 'F', 3, 700, 420, 0, 0, 0.4);
  place(state, 'E', 3, 590, 330, 0, 0, Math.PI);
  state.ball.x = cx; state.ball.y = GOAL_CY;
  return state;
}
