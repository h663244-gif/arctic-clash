// Arctic Clash renderer: aurora sky, frozen rink, skaters, HUD and overlays. All procedural.
import { BALL_R, GOAL, GOAL_CY, H, PLAYER_R, RINK, TEAMS, W } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function sky(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, '#040b1c');
  g.addColorStop(0.55, '#0a2547');
  g.addColorStop(1, '#123a5e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 430);
  // Stars.
  for (const s of state.stars) {
    const a = 0.35 + 0.35 * Math.sin(t * 1.4 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe6ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Aurora ribbons: layered sine curtains.
  const ribbons = [
    { base: 96, amp: 34, col: '76,255,178', a: 0.30, w: 46, sp: 0.35 },
    { base: 150, amp: 26, col: '64,224,255', a: 0.22, w: 34, sp: 0.5 },
    { base: 60, amp: 22, col: '190,120,255', a: 0.16, w: 26, sp: 0.28 },
  ];
  for (const rb of ribbons) {
    ctx.globalAlpha = rb.a;
    ctx.strokeStyle = `rgba(${rb.col},1)`;
    ctx.lineWidth = rb.w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 14) {
      const y = rb.base + Math.sin(x * 0.004 + t * rb.sp) * rb.amp + Math.sin(x * 0.0113 + t * rb.sp * 1.7) * rb.amp * 0.5;
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Moon, kept clear of the top-right corner tag.
  ctx.fillStyle = '#f4f8ff';
  ctx.beginPath(); ctx.arc(1005, 58, 28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(6,14,30,0.85)';
  ctx.beginPath(); ctx.arc(1016, 50, 24, 0, Math.PI * 2); ctx.fill();
  // Distant pines + mountain silhouette.
  ctx.fillStyle = '#081527';
  ctx.beginPath();
  ctx.moveTo(0, 330);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 300 - Math.abs(Math.sin(x * 0.008)) * 60 - (x % 160 === 0 ? 34 : 0));
  ctx.lineTo(W, 340); ctx.lineTo(0, 340); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0a1c33';
  for (let x = 24; x < W; x += 58) {
    const hgt = 34 + ((x * 37) % 26);
    ctx.beginPath();
    ctx.moveTo(x - 13, 336); ctx.lineTo(x, 336 - hgt); ctx.lineTo(x + 13, 336); ctx.closePath(); ctx.fill();
  }
}

function rink(ctx, state) {
  // Apron around the boards.
  ctx.fillStyle = '#0d2036';
  ctx.fillRect(0, 96, W, H - 96);
  // Ice sheet.
  const ice = ctx.createLinearGradient(0, RINK.top, 0, RINK.bottom);
  ice.addColorStop(0, '#e8f5fc');
  ice.addColorStop(0.5, '#d3e9f6');
  ice.addColorStop(1, '#c2dfef');
  ctx.fillStyle = ice;
  rr(ctx, RINK.left, RINK.top, RINK.right - RINK.left, RINK.bottom - RINK.top, 26);
  ctx.fill();
  ctx.save();
  rr(ctx, RINK.left, RINK.top, RINK.right - RINK.left, RINK.bottom - RINK.top, 26);
  ctx.clip();
  // Ice sheen bands.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(RINK.left + i * 230 - 60, RINK.bottom);
    ctx.lineTo(RINK.left + i * 230 + 40, RINK.top);
    ctx.lineTo(RINK.left + i * 230 + 110, RINK.top);
    ctx.lineTo(RINK.left + i * 230 + 10, RINK.bottom);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Cracks.
  ctx.strokeStyle = 'rgba(120,170,205,0.55)';
  ctx.lineWidth = 1.4;
  for (const pts of state.cracks) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  // Markings: center line, circle, faceoff dots, creases.
  ctx.strokeStyle = 'rgba(220,70,70,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(640, RINK.top); ctx.lineTo(640, RINK.bottom); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,120,180,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, GOAL_CY, 92, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(220,70,70,0.85)';
  ctx.beginPath(); ctx.arc(640, GOAL_CY, 7, 0, Math.PI * 2); ctx.fill();
  for (const gx of [RINK.left + 190, RINK.right - 190]) {
    for (const gy of [GOAL_CY - 130, GOAL_CY + 130]) {
      ctx.beginPath(); ctx.arc(gx, gy, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Goal creases.
  ctx.strokeStyle = 'rgba(60,120,180,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(RINK.left, GOAL_CY, 96, -Math.PI / 2.6, Math.PI / 2.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(RINK.right, GOAL_CY, 96, Math.PI - Math.PI / 2.6, Math.PI + Math.PI / 2.6); ctx.stroke();
  ctx.restore();
  // Boards: white wall with blue kickplate and sponsor stripes.
  ctx.strokeStyle = '#f6fbff';
  ctx.lineWidth = 12;
  rr(ctx, RINK.left, RINK.top, RINK.right - RINK.left, RINK.bottom - RINK.top, 26);
  ctx.stroke();
  ctx.strokeStyle = '#1d6fb8';
  ctx.lineWidth = 3;
  rr(ctx, RINK.left + 6, RINK.top + 6, RINK.right - RINK.left - 12, RINK.bottom - RINK.top - 12, 20);
  ctx.stroke();
  // Goals: posts + nets behind the lines.
  for (const side of ['L', 'R']) {
    const gx = side === 'L' ? RINK.left : RINK.right;
    const dir = side === 'L' ? -1 : 1;
    ctx.fillStyle = 'rgba(230,242,250,0.9)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), GOAL_CY - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = 'rgba(140,175,200,0.7)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const x = gx + dir * (GOAL.depth * i) / 4;
      ctx.beginPath(); ctx.moveTo(x, GOAL_CY - GOAL.half); ctx.lineTo(x, GOAL_CY + GOAL.half); ctx.stroke();
    }
    for (let i = 1; i < 5; i++) {
      const y = GOAL_CY - GOAL.half + (GOAL.half * 2 * i) / 5;
      ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + dir * GOAL.depth, y); ctx.stroke();
    }
    ctx.fillStyle = '#ff4d4d';
    ctx.fillRect(gx - GOAL.post / 2, GOAL_CY - GOAL.half - GOAL.post / 2, GOAL.post, GOAL.post);
    ctx.fillRect(gx - GOAL.post / 2, GOAL_CY + GOAL.half - GOAL.post / 2, GOAL.post, GOAL.post);
  }
}

function skater(ctx, p, team, controlled, t) {
  const T = TEAMS[team];
  // Shadow on the ice.
  ctx.fillStyle = 'rgba(20,50,80,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + PLAYER_R - 2, PLAYER_R - 3, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Skate glide streak when fast.
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > 130) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - (p.vx / sp) * 26, p.y - (p.vy / sp) * 26);
    ctx.lineTo(p.x - (p.vx / sp) * 12, p.y - (p.vy / sp) * 12);
    ctx.stroke();
  }
  // Body: jersey circle with trim ring.
  ctx.fillStyle = T.jersey;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = T.trim;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R - 1.5, 0, Math.PI * 2); ctx.stroke();
  // Facing wedge.
  ctx.fillStyle = T.trim;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.face) * (PLAYER_R - 3), p.y + Math.sin(p.face) * (PLAYER_R - 3));
  ctx.lineTo(p.x + Math.cos(p.face + 2.5) * (PLAYER_R - 8), p.y + Math.sin(p.face + 2.5) * (PLAYER_R - 8));
  ctx.lineTo(p.x + Math.cos(p.face - 2.5) * (PLAYER_R - 8), p.y + Math.sin(p.face - 2.5) * (PLAYER_R - 8));
  ctx.closePath(); ctx.fill();
  // Head.
  ctx.fillStyle = p.role === 'GK' ? '#ffd34d' : T.skin;
  ctx.beginPath(); ctx.arc(p.x, p.y - 4, 6.5, 0, Math.PI * 2); ctx.fill();
  // Number.
  ctx.fillStyle = team === 'F' ? '#0b3d66' : '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 8);
  // Control ring for the human skater.
  if (controlled) {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 5 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function ball(ctx, state) {
  const b = state.ball;
  // Shot trail: brighter and slightly larger so a flying shot reads on pale ice.
  for (const tr of state.trail) {
    ctx.globalAlpha = Math.max(0, tr.life / 0.28) * 0.65;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(tr.x, tr.y, BALL_R - 1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(20,50,80,0.28)';
  ctx.beginPath(); ctx.ellipse(b.x + 2, b.y + BALL_R - 3, BALL_R - 1, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fdfdfd';
  ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#26313d';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R - 0.75, 0, Math.PI * 2); ctx.stroke();
  // Spots rotate with the ball's spin.
  ctx.fillStyle = '#26313d';
  for (let i = 0; i < 3; i++) {
    const a = b.spin + (i * Math.PI * 2) / 3;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 4.5, b.y + Math.sin(a) * 4.5, 2.1, 0, Math.PI * 2); ctx.fill();
  }
}

function hud(ctx, state) {
  const cx = W / 2;
  const m = Math.floor(state.clock / 60), s = Math.floor(state.clock % 60);
  const clock = `${m}:${String(s).padStart(2, '0')}`;
  // Scoreboard pill.
  ctx.fillStyle = 'rgba(4,12,24,0.82)';
  rr(ctx, cx - 218, 14, 436, 62, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,255,0.5)';
  ctx.lineWidth = 1.5;
  rr(ctx, cx - 218, 14, 436, 62, 14); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.F.jersey;
  ctx.fillText('FROST', cx - 148, 45);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${state.scoreF}  –  ${state.scoreE}`, cx, 45);
  ctx.fillStyle = TEAMS.E.accent;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('EMBER', cx + 148, 45);
  // Clock chip below the pill.
  ctx.fillStyle = 'rgba(4,12,24,0.82)';
  rr(ctx, cx - 52, 80, 104, 30, 9); ctx.fill();
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(clock, cx, 96);
  // Corner tag.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(220,238,255,0.9)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('ARCTIC CLASH  •  4v4  •  FROZEN LAKE', 24, 34);
  ctx.textAlign = 'right';
  ctx.fillText('ICE PHYSICS: GLIDE!', W - 24, 34);
}

function banner(ctx, text, sub, y, color) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(4,12,24,0.55)';
  const w = ctx.measureText(text).width + 80;
  rr(ctx, W / 2 - w / 2, y - 44, w, 88, 16); ctx.fill();
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(text, W / 2, y);
  if (sub) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#dbeeff';
    ctx.fillText(sub, W / 2, y + 40);
  }
}

export function render(ctx, state, t) {
  ctx.clearRect(0, 0, W, H);
  sky(ctx, state, t);
  rink(ctx, state);
  // Particles (goal bursts).
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Skaters sorted by y so lower ones overlap naturally.
  const order = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of order) skater(ctx, p, p.team, state.players[state.controlled] === p && state.phase === 'playing', t);
  ball(ctx, state);
  // Falling snow over everything.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const f of state.flakes) {
    const y = (f.y + t * f.v) % H;
    ctx.beginPath(); ctx.arc(f.x, y, f.s, 0, Math.PI * 2); ctx.fill();
  }
  hud(ctx, state);

  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(3,9,20,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eaf7ff';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('ARCTIC CLASH', W / 2, 236);
    ctx.fillStyle = '#8fd8ff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('4-A-SIDE SOCCER ON A FROZEN LAKE  •  UNDER THE AURORA', W / 2, 292);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('WASD / ARROWS — skate  •  SPACE or CLICK — shoot toward the cursor  •  ENTER — kick off', W / 2, 356);
    ctx.fillText('Ice is slippery: glide into turns, and let your shots slide.', W / 2, 386);
    const b = state.startBtn;
    ctx.fillStyle = '#ff7a1a';
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('KICK OFF', W / 2, b.y + b.h / 2);
  }
  if (state.phase === 'goal' && state.messageTimer > 0) {
    banner(ctx, state.message, state.scorer === 'F' ? 'Frost finds the net through the ice!' : 'Ember burns one past the keeper!', 250, state.scorer === 'F' ? '#8fd8ff' : '#ff7a1a');
  }
  if (state.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(3,9,20,0.55)';
    ctx.fillRect(0, 0, W, H);
    banner(ctx, 'FULL TIME', `FROST ${state.scoreF}  –  ${state.scoreE} EMBER`, 240, '#ffe14d');
    const b = state.playAgain;
    ctx.fillStyle = '#ff7a1a';
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PLAY AGAIN', W / 2, b.y + b.h / 2);
  }
}
