// Arctic Clash world: match state, ice physics, arcade AI, goals and clock.
// FROST attacks the right goal; EMBER attacks the left goal.
import {
  BALL_BOUNCE, BALL_FRICTION, BALL_R, DRIBBLE_RANGE, FORMATION, GOAL, GOAL_CY,
  KEEPER_MAX_SPEED, MATCH_SECONDS, PLAYER_ACCEL, PLAYER_GLIDE_DAMP,
  PLAYER_MAX_SPEED, PLAYER_R, RINK, SHOT_SPEED, SHOT_TRAIL_MIN_SPEED, TEAMS,
} from './config.js';
import { mulberry32, range } from './rng.js';

export function formationSpot(team, i, ballX) {
  const f = FORMATION[team][i];
  const x = RINK.left + f.fx * (RINK.right - RINK.left);
  const y = RINK.top + f.fy * (RINK.bottom - RINK.top);
  // Formation leans toward the ball so the shape shifts with play.
  const lean = (ballX - (RINK.left + RINK.right) / 2) * 0.22;
  return { x: x + lean * (f.role === 'GK' ? 0.15 : 1), y, role: f.role, num: f.num };
}

export function createMatch(seed) {
  const rng = mulberry32(seed);
  const players = [];
  for (const team of ['F', 'E']) {
    for (let i = 0; i < 4; i++) {
      const spot = formationSpot(team, i, (RINK.left + RINK.right) / 2);
      players.push({
        team, role: spot.role, num: spot.num,
        x: spot.x, y: spot.y, vx: 0, vy: 0,
        face: team === 'F' ? 0 : Math.PI, kickCd: 0, slide: 0,
      });
    }
  }
  const stars = [];
  for (let i = 0; i < 130; i++) stars.push({ x: rng() * 1280, y: rng() * 300, r: range(rng, 0.6, 1.9), tw: range(rng, 0, Math.PI * 2) });
  const cracks = [];
  for (let i = 0; i < 14; i++) {
    const x = range(rng, RINK.left + 40, RINK.right - 40);
    const y = range(rng, RINK.top + 30, RINK.bottom - 30);
    const pts = [{ x, y }];
    let cx = x, cy = y, ang = rng() * Math.PI * 2;
    for (let k = 0; k < 4; k++) { ang += range(rng, -0.9, 0.9); cx += Math.cos(ang) * range(rng, 18, 46); cy += Math.sin(ang) * range(rng, 18, 46); pts.push({ x: cx, y: cy }); }
    cracks.push(pts);
  }
  const flakes = [];
  for (let i = 0; i < 90; i++) flakes.push({ x: rng() * 1280, y: rng() * 720, s: range(rng, 0.8, 2.4), v: range(rng, 12, 34) });
  return {
    seed, time: 0, clock: MATCH_SECONDS, scoreF: 0, scoreE: 0,
    phase: 'title', goalTimer: 0, scorer: null,
    ball: { x: (RINK.left + RINK.right) / 2, y: GOAL_CY, vx: 0, vy: 0, spin: 0 },
    players, stars, cracks, flakes, particles: [], trail: [],
    controlled: 3, switchCd: 0, message: '', messageTimer: 0,
    playAgain: { x: 540, y: 520, w: 200, h: 56 },
    startBtn: { x: 540, y: 556, w: 200, h: 56 },
  };
}

export function resetKickoff(state, concedeTeam) {
  const cx = (RINK.left + RINK.right) / 2;
  state.players.forEach((p, k) => {
    const spot = formationSpot(p.team, k % 4, cx);
    p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0; p.kickCd = 0;
    p.face = p.team === 'F' ? 0 : Math.PI;
  });
  state.ball.x = cx; state.ball.y = GOAL_CY; state.ball.vx = 0; state.ball.vy = 0;
  state.trail = [];
  if (concedeTeam) {
    // The team that conceded kicks off: nudge the ball toward their forward.
    state.ball.vx = concedeTeam === 'F' ? -60 : 60;
  }
}

function clampToRink(p) {
  p.x = Math.max(RINK.left + PLAYER_R, Math.min(RINK.right - PLAYER_R, p.x));
  p.y = Math.max(RINK.top + PLAYER_R, Math.min(RINK.bottom - PLAYER_R, p.y));
}

function nearestToBall(state, team, excludeKeeper) {
  let best = null, bd = Infinity;
  for (const p of state.players) {
    if (p.team !== team) continue;
    if (excludeKeeper && p.role === 'GK') continue;
    const d = (p.x - state.ball.x) ** 2 + (p.y - state.ball.y) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function moveToward(p, tx, ty, dt, maxSpeed) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  const ux = dx / d, uy = dy / d;
  p.vx += ux * PLAYER_ACCEL * dt;
  p.vy += uy * PLAYER_ACCEL * dt;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > maxSpeed) { p.vx = (p.vx / sp) * maxSpeed; p.vy = (p.vy / sp) * maxSpeed; }
  if (sp > 20) p.face = Math.atan2(p.vy, p.vx);
}

// Arcade AI: closest outfield chases, others hold a ball-leaning shape, keeper guards the line.
// The human-controlled skater is never driven by the AI.
function runAI(state, dt, controlledIdx) {
  for (const team of ['F', 'E']) {
    const chase = nearestToBall(state, team, true);
    const ownGoalX = team === 'F' ? RINK.left : RINK.right;
    state.players.forEach((p, k) => {
      if (p.team !== team) return;
      if (k === controlledIdx) return;
      if (p.role === 'GK') {
        const ty = Math.max(GOAL_CY - GOAL.half + 20, Math.min(GOAL_CY + GOAL.half - 20, state.ball.y));
        moveToward(p, ownGoalX + (team === 'F' ? 20 : -20), ty, dt, KEEPER_MAX_SPEED);
        return;
      }
      if (p === chase) {
        moveToward(p, state.ball.x, state.ball.y, dt, PLAYER_MAX_SPEED * 0.94);
      } else {
        const spot = formationSpot(team, k % 4, state.ball.x);
        moveToward(p, spot.x, spot.y, dt, PLAYER_MAX_SPEED * 0.8);
      }
    });
  }
}

function collidePlayers(state) {
  const ps = state.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i], b = ps[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = PLAYER_R * 2 - 4;
      if (d > 0 && d < min) {
        const push = (min - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      }
    }
  }
}

function ballPhysics(state, dt) {
  const b = state.ball;
  // Ice friction: the puck-like ball glides a long way.
  const keep = Math.exp(-BALL_FRICTION * dt);
  b.vx *= keep; b.vy *= keep;
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.spin += Math.hypot(b.vx, b.vy) * dt * 0.02;

  // Boards: bounce everywhere except inside a goal mouth on the goal lines.
  const inMouth = Math.abs(b.y - GOAL_CY) < GOAL.half - BALL_R;
  if (b.y - BALL_R < RINK.top) { b.y = RINK.top + BALL_R; b.vy = Math.abs(b.vy) * BALL_BOUNCE; }
  if (b.y + BALL_R > RINK.bottom) { b.y = RINK.bottom - BALL_R; b.vy = -Math.abs(b.vy) * BALL_BOUNCE; }
  if (!inMouth) {
    if (b.x - BALL_R < RINK.left) { b.x = RINK.left + BALL_R; b.vx = Math.abs(b.vx) * BALL_BOUNCE; }
    if (b.x + BALL_R > RINK.right) { b.x = RINK.right - BALL_R; b.vx = -Math.abs(b.vx) * BALL_BOUNCE; }
  }
  // Net: stop the ball inside the goal box once it crosses the line in the mouth.
  if (inMouth) {
    if (b.x < RINK.left - GOAL.depth) { b.x = RINK.left - GOAL.depth; b.vx = 0; }
    if (b.x > RINK.right + GOAL.depth) { b.x = RINK.right + GOAL.depth; b.vx = 0; }
  }

  // Player contact: soft body push + dribble assist so the ball can be carried.
  for (const p of state.players) {
    const dx = b.x - p.x, dy = b.y - p.y;
    const d = Math.hypot(dx, dy), min = PLAYER_R + BALL_R;
    if (d > 0 && d < min) {
      const ux = dx / d, uy = dy / d;
      b.x = p.x + ux * min; b.y = p.y + uy * min;
      const push = Math.max(0, 260 - Math.hypot(b.vx - p.vx, b.vy - p.vy)) * 0.35;
      b.vx += ux * push + p.vx * 0.25;
      b.vy += uy * push + p.vy * 0.25;
    }
    // Dribble: a slow ball near a moving player's feet is shepherded along.
    if (d < DRIBBLE_RANGE && Math.hypot(b.vx, b.vy) < 300) {
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 40) {
        b.vx += (p.vx * 1.08 - b.vx) * Math.min(1, 6 * dt);
        b.vy += (p.vy * 1.08 - b.vy) * Math.min(1, 6 * dt);
      }
    }
  }

  // Trail for fast shots (drawn as a fading streak).
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > SHOT_TRAIL_MIN_SPEED) state.trail.push({ x: b.x, y: b.y, life: 0.28 });
  for (const t of state.trail) t.life -= dt;
  state.trail = state.trail.filter((t) => t.life > 0);
}

function checkGoal(state) {
  const b = state.ball;
  const inMouth = Math.abs(b.y - GOAL_CY) < GOAL.half - BALL_R;
  if (!inMouth) return;
  if (b.x + BALL_R < RINK.left) {
    state.scoreE += 1; state.scorer = 'E'; state.phase = 'goal'; state.goalTimer = 1.8;
    state.message = 'EMBER SCORES!'; state.messageTimer = 1.8;
    burst(state, b.x, b.y, TEAMS.E.accent);
  } else if (b.x - BALL_R > RINK.right) {
    state.scoreF += 1; state.scorer = 'F'; state.phase = 'goal'; state.goalTimer = 1.8;
    state.message = 'FROST SCORES!'; state.messageTimer = 1.8;
    burst(state, b.x, b.y, TEAMS.F.accent);
  }
}

function burst(state, x, y, color) {
  const rng = mulberry32((state.seed + 77) ^ ((x | 0) * 31 + (y | 0)));
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2, s = range(rng, 60, 260);
    state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: range(rng, 0.4, 0.9), max: 0.9, color, r: range(rng, 2, 5) });
  }
}

export function humanInput(state, input, dt) {
  const me = state.players[state.controlled];
  if (!me || me.role === 'GK') return;
  let ax = 0, ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax || ay) {
    const n = Math.hypot(ax, ay);
    me.vx += (ax / n) * PLAYER_ACCEL * dt;
    me.vy += (ay / n) * PLAYER_ACCEL * dt;
    const sp = Math.hypot(me.vx, me.vy);
    if (sp > PLAYER_MAX_SPEED) { me.vx = (me.vx / sp) * PLAYER_MAX_SPEED; me.vy = (me.vy / sp) * PLAYER_MAX_SPEED; }
    me.face = Math.atan2(me.vy, me.vx);
  }
  me.kickCd = Math.max(0, me.kickCd - dt);
  if (input.shoot && me.kickCd <= 0) {
    const b = state.ball;
    const d = Math.hypot(b.x - me.x, b.y - me.y);
    if (d < DRIBBLE_RANGE + 14) {
      const tx = input.aimX ?? (me.x + Math.cos(me.face) * 100);
      const ty = input.aimY ?? (me.y + Math.sin(me.face) * 100);
      const ang = Math.atan2(ty - me.y, tx - me.x);
      b.vx = Math.cos(ang) * SHOT_SPEED; b.vy = Math.sin(ang) * SHOT_SPEED;
      me.kickCd = 0.35; me.face = ang;
    }
  }
  // Switch control to the FROST outfield player nearest the ball, on a cooldown.
  state.switchCd -= dt;
  if (state.switchCd <= 0) {
    const near = nearestToBall(state, 'F', true);
    const idx = state.players.indexOf(near);
    if (idx !== -1 && idx !== state.controlled) {
      const cur = state.players[state.controlled];
      const dc = Math.hypot(state.ball.x - cur.x, state.ball.y - cur.y);
      const dn = Math.hypot(state.ball.x - near.x, state.ball.y - near.y);
      if (dn < dc - 60) { state.controlled = idx; state.switchCd = 0.4; }
    }
  }
}

export function step(state, input, dt) {
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 300 * dt; pt.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    ballPhysics(state, dt);
    if (state.goalTimer <= 0) {
      resetKickoff(state, state.scorer === 'F' ? 'E' : 'F');
      state.phase = state.clock <= 0 ? 'fulltime' : 'playing';
    }
    return;
  }
  if (state.phase !== 'playing') return;

  state.clock -= dt;
  if (state.clock <= 0) { state.clock = 0; state.phase = 'fulltime'; return; }

  // Glide: every skater keeps sliding, input only adds force.
  for (const p of state.players) {
    const keep = Math.exp(-PLAYER_GLIDE_DAMP * dt);
    p.vx *= keep; p.vy *= keep;
  }
  humanInput(state, input, dt);
  runAI(state, dt, state.controlled);
  for (const p of state.players) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    clampToRink(p);
  }
  collidePlayers(state);
  ballPhysics(state, dt);
  checkGoal(state);
}

export function startMatch(state) {
  resetKickoff(state, null);
  state.scoreF = 0; state.scoreE = 0;
  state.clock = MATCH_SECONDS; state.phase = 'playing';
  state.message = ''; state.messageTimer = 0; state.particles = [];
}
