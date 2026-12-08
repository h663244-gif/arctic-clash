// Arctic Clash — frozen-lake 4-a-side soccer: tuning constants in one place.
export const W = 1280;
export const H = 720;

// Rink (playable ice) with boards around it; goals sit on the left/right lines.
export const RINK = { left: 96, right: 1184, top: 128, bottom: 648 };
export const GOAL = { half: 74, depth: 26, post: 7 }; // mouth half-height, net depth
export const GOAL_CY = (RINK.top + RINK.bottom) / 2;

export const MATCH_SECONDS = 120; // 2:00 match
export const PLAYER_R = 17;
export const BALL_R = 9;

// Ice physics: long glides, gentle stops. Players accelerate hard but keep sliding.
export const PLAYER_ACCEL = 1500;
export const PLAYER_MAX_SPEED = 265;
export const PLAYER_GLIDE_DAMP = 0.5; // velocity retained per second with no input
export const KEEPER_MAX_SPEED = 300;
export const BALL_FRICTION = 0.32; // velocity retained per second on ice
export const BALL_BOUNCE = 0.72;
export const SHOT_SPEED = 660;
export const SHOT_TRAIL_MIN_SPEED = 380; // ball faster than this draws a streak
export const DRIBBLE_RANGE = 27;

export const TEAMS = {
  F: { name: 'FROST', short: 'FRO', jersey: '#8fd8ff', trim: '#ffffff', shorts: '#eaf7ff', skin: '#f2c89b', accent: '#1d6fb8' },
  E: { name: 'EMBER', short: 'EMB', jersey: '#2e3238', trim: '#ff7a1a', shorts: '#1b1d21', skin: '#8a5a3b', accent: '#ff7a1a' },
};

export const FORMATION = {
  // 4-a-side: keeper + 3 outfield, in rink fractions (x from own goal, y).
  F: [
    { role: 'GK', fx: 0.045, fy: 0.5, num: 1 },
    { role: 'DF', fx: 0.30, fy: 0.5, num: 4 },
    { role: 'MF', fx: 0.48, fy: 0.28, num: 8 },
    { role: 'FW', fx: 0.52, fy: 0.72, num: 9 },
  ],
  E: [
    { role: 'GK', fx: 0.955, fy: 0.5, num: 1 },
    { role: 'DF', fx: 0.70, fy: 0.5, num: 5 },
    { role: 'MF', fx: 0.52, fy: 0.72, num: 7 },
    { role: 'FW', fx: 0.48, fy: 0.28, num: 10 },
  ],
};
