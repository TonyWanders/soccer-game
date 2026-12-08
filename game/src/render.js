// Rendering: broadcast projection of the whole pitch, stadium,
// pitch markings, goals, players, ball and particles.
import { ctx, W, H, SHOT, clamp, lerp, PX, PY, GOAL_HALF, TEAMS, G } from './state.js';

// ---------- projection: broadcast view of the whole pitch ----------
export function project(x, y) {
  const t = clamp((y + PY) / (PY * 2), 0, 1);
  const screenY = lerp(132, 646, Math.pow(t, 0.94));
  const halfW = lerp(428, 566, t);
  return { x: W / 2 + (x / PX) * halfW, y: screenY, s: lerp(0.62, 1.18, t), t };
}
export function screenToPitch(sx, sy) {
  const t = clamp(Math.pow(clamp((sy - 132) / 514, 0, 1), 1 / 0.94), 0, 1);
  const halfW = lerp(428, 566, t);
  return { x: clamp((sx - W / 2) / halfW * PX, -PX, PX), y: t * PY * 2 - PY };
}
export function pitchQuad(x1, y1, x2, y2, x3, y3, x4, y4, fill) {
  const a = project(x1, y1);
  const b = project(x2, y2);
  const c = project(x3, y3);
  const d = project(x4, y4);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
export function pitchLine(points, width, colour) {
  ctx.beginPath();
  points.forEach((pt, i) => {
    const s = project(pt[0], pt[1]);
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.strokeStyle = colour || 'rgba(255,255,255,0.92)';
  ctx.lineWidth = width || 2.4;
  ctx.stroke();
}
export const CROWD = [];
{
  let s = 1234567;
  const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const palette = ['#f5a623', '#0e7c86', '#f4f1e8', '#c62f4d', '#ffd23f', '#7fb3d5', '#e8b4b8'];
  for (let i = 0; i < 2600; i++) {
    CROWD.push({ x: r() * W, y: r(), c: palette[Math.floor(r() * palette.length)], r: 1.4 + r() * 2.2, ph: r() * 6.28 });
  }
}
export function drawStadium() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#141b45');
  sky.addColorStop(0.24, '#3b2a63');
  sky.addColorStop(0.42, '#8a4a6b');
  sky.addColorStop(0.55, '#1d5c46');
  sky.addColorStop(1, '#0d3d2c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Stands: far bank behind the top touchline, near bank at the bottom.
  ctx.fillStyle = '#232a52';
  ctx.fillRect(0, 34, W, 86);
  ctx.fillStyle = '#1b2145';
  ctx.fillRect(0, 664, W, 56);
  const bounce = G.crowdPulse * 3;
  for (const fan of CROWD) {
    const far = fan.y < 0.72;
    const y = far ? 40 + fan.y * 104 : 668 + (fan.y - 0.72) * 150;
    const hop = Math.sin(G.time * 6 + fan.ph) * bounce;
    ctx.fillStyle = fan.c;
    ctx.globalAlpha = far ? 0.85 : 0.95;
    ctx.beginPath();
    ctx.arc(fan.x, y + hop, fan.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Roof line and banner.
  ctx.fillStyle = '#0e1330';
  ctx.fillRect(0, 0, W, 36);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('L A N T E R N   P A R K', W / 2, 25);
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#aeb8e8';
  ctx.fillText('LANTERN CITY', 150, 24);
  ctx.fillText('HARBOR ROVERS', W - 150, 24);
  // Floodlight towers with glow.
  for (const fx of [58, W - 58]) {
    ctx.strokeStyle = '#39406e';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(fx, 150); ctx.lineTo(fx, 52); ctx.stroke();
    const glow = ctx.createRadialGradient(fx, 46, 4, fx, 46, 130);
    glow.addColorStop(0, 'rgba(255,244,190,0.85)');
    glow.addColorStop(1, 'rgba(255,244,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 130, -84, 260, 260);
    ctx.fillStyle = '#fff6cf';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) ctx.fillRect(fx - 17 + c * 13, 34 + r * 12, 9, 8);
  }
  // Advertising boards around the pitch apron.
  const boards = ['LANTERN LEAGUE', 'GLOW COLA', 'HARBOR FERRY', 'NIGHT MARKET', 'AMBER BOOTS', 'CITY BAKERY'];
  ctx.font = '800 13px system-ui, sans-serif';
  boards.forEach((text, i) => {
    const x = 92 + i * 184;
    ctx.fillStyle = i % 2 ? '#0e7c86' : '#f5a623';
    ctx.fillRect(x, 116, 176, 17);
    ctx.fillStyle = i % 2 ? '#ffffff' : '#173042';
    ctx.fillText(text, x + 88, 129);
  });
}
export function drawPitch() {
  // Apron, then mowing stripes.
  pitchQuad(-PX - 6, -PY - 4, PX + 6, -PY - 4, PX + 6, PY + 4, -PX - 6, PY + 4, '#14532d');
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    const x1 = -PX + (i * PX * 2) / stripes;
    const x2 = -PX + ((i + 1) * PX * 2) / stripes;
    pitchQuad(x1, -PY, x2, -PY, x2, PY, x1, PY, i % 2 ? '#1e7a3c' : '#249148');
  }
  // Floodlight sheen.
  const sheen = ctx.createRadialGradient(W / 2, 380, 80, W / 2, 380, 720);
  sheen.addColorStop(0, 'rgba(255,255,220,0.13)');
  sheen.addColorStop(1, 'rgba(0,0,30,0.20)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 110, W, 580);
  // Markings.
  pitchLine([[-PX, -PY], [PX, -PY], [PX, PY], [-PX, PY], [-PX, -PY]], 3);
  pitchLine([[0, -PY], [0, PY]], 2.6);
  const circle = [];
  for (let i = 0; i <= 48; i++) {
    const a = i / 48 * Math.PI * 2;
    circle.push([Math.cos(a) * 9.15, Math.sin(a) * 9.15]);
  }
  pitchLine(circle, 2.6);
  for (const dir of [-1, 1]) {
    const gx = dir * PX;
    pitchLine([[gx, -20], [gx - dir * 16.5, -20], [gx - dir * 16.5, 20], [gx, 20]], 2.6);
    pitchLine([[gx, -9.2], [gx - dir * 5.5, -9.2], [gx - dir * 5.5, 9.2], [gx, 9.2]], 2.4);
    const arc = [];
    for (let i = 0; i <= 24; i++) {
      const a = -0.93 + i / 24 * 1.86;
      arc.push([gx - dir * 11 + Math.cos(a) * 9.15 * -dir, Math.sin(a) * 9.15]);
    }
    pitchLine(arc, 2.2);
    const spot = project(gx - dir * 11, 0);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(spot.x, spot.y, 2.6, 0, 6.29); ctx.fill();
    for (const cy of [-PY, PY]) {
      const cornerArc = [];
      for (let i = 0; i <= 10; i++) {
        const a = i / 10 * Math.PI / 2;
        cornerArc.push([dir * PX - dir * Math.cos(a) * 1.6, cy - Math.sign(cy) * Math.sin(a) * 1.6]);
      }
      pitchLine(cornerArc, 2);
    }
  }
  const centre = project(0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(centre.x, centre.y, 3, 0, 6.29); ctx.fill();
  drawGoal(-1);
  drawGoal(1);
}
export function drawGoal(dir) {
  const mouthTop = project(dir * PX, -GOAL_HALF);
  const mouthBottom = project(dir * PX, GOAL_HALF);
  const backTop = project(dir * (PX + 3.4), -GOAL_HALF);
  const backBottom = project(dir * (PX + 3.4), GOAL_HALF);
  const lift = 34 * mouthTop.s;
  // Net.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(lerp(mouthTop.x, mouthBottom.x, t), lerp(mouthTop.y, mouthBottom.y, t) - lift);
    ctx.lineTo(lerp(backTop.x, backBottom.x, t), lerp(backTop.y, backBottom.y, t) - lift * 0.72);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lerp(mouthTop.x, backTop.x, t), lerp(mouthTop.y, backTop.y, t) - lift);
    ctx.lineTo(lerp(mouthBottom.x, backBottom.x, t), lerp(mouthBottom.y, backBottom.y, t) - lift);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,248,255,0.13)';
  ctx.beginPath();
  ctx.moveTo(mouthTop.x, mouthTop.y - lift);
  ctx.lineTo(mouthBottom.x, mouthBottom.y - lift);
  ctx.lineTo(backBottom.x, backBottom.y - lift * 0.72);
  ctx.lineTo(backTop.x, backTop.y - lift * 0.72);
  ctx.closePath(); ctx.fill();
  // Posts and bar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(mouthTop.x, mouthTop.y); ctx.lineTo(mouthTop.x, mouthTop.y - lift);
  ctx.lineTo(mouthBottom.x, mouthBottom.y - lift); ctx.lineTo(mouthBottom.x, mouthBottom.y);
  ctx.stroke();
  ctx.strokeStyle = dir < 0 ? '#f5a623' : '#c62f4d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mouthTop.x, mouthTop.y - lift); ctx.lineTo(mouthBottom.x, mouthBottom.y - lift);
  ctx.stroke();
}

// ---------- players and ball ----------
export function drawPlayer(p) {
  const s = project(p.x, p.y);
  const scale = s.s * 1.24;
  const team = TEAMS[p.team];
  const shirt = p.role === 'GK' ? team.gk : team.shirt;
  const trim = p.role === 'GK' ? '#173042' : team.shirt2;
  const running = clamp(p.speedNow / 13, 0, 1.25);
  const swing = Math.sin(p.phase) * 9 * scale * running;
  const bob = Math.abs(Math.sin(p.phase)) * 2.4 * scale * running;
  const jump = p.celebrate > 0 ? Math.abs(Math.sin(G.time * 7 + p.num)) * 12 * scale : 0;
  const dive = p.diveT > 0 ? p.diveDir * 16 * scale : 0;
  const x = s.x + dive * 0.4;
  const groundY = s.y;
  const hipY = groundY - 21 * scale - bob - jump;
  const shoulderY = hipY - 17 * scale;
  const headY = shoulderY - 8.5 * scale;
  // Shadow.
  ctx.fillStyle = 'rgba(0,30,12,0.38)';
  ctx.beginPath();
  ctx.ellipse(s.x + 5 * scale, groundY + 2, 13 * scale, 4.2 * scale, 0, 0, 6.29);
  ctx.fill();
  // Controlled marker.
  if (p === G.controlled && p.team === 0 && (G.state === 'play' || SHOT)) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(s.x, groundY + 2, 16 * scale, 5.6 * scale, 0, 0, 6.29);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(s.x - 6, headY - 18 * scale);
    ctx.lineTo(s.x + 6, headY - 18 * scale);
    ctx.lineTo(s.x, headY - 11 * scale);
    ctx.closePath(); ctx.fill();
  }
  ctx.lineCap = 'round';
  // Legs with socks and boots.
  for (const side of [-1, 1]) {
    const footX = x + side * 4.6 * scale + swing * side;
    const footY = groundY - Math.max(0, Math.sin(p.phase + (side > 0 ? 0 : Math.PI))) * 5 * scale * running - jump;
    const kneeX = x + side * 4 * scale + swing * side * 0.45;
    const kneeY = (hipY + footY) / 2;
    ctx.strokeStyle = p.skin;
    ctx.lineWidth = 4.6 * scale;
    ctx.beginPath(); ctx.moveTo(x + side * 3.4 * scale, hipY); ctx.lineTo(kneeX, kneeY); ctx.stroke();
    ctx.strokeStyle = team.socks;
    ctx.lineWidth = 4.2 * scale;
    ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(footX, footY - 2 * scale); ctx.stroke();
    ctx.fillStyle = '#14181f';
    ctx.beginPath(); ctx.ellipse(footX + 2.4 * scale, footY, 4.6 * scale, 2.2 * scale, 0, 0, 6.29); ctx.fill();
  }
  // Shorts.
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.moveTo(x - 8 * scale, hipY - 7 * scale);
  ctx.lineTo(x + 8 * scale, hipY - 7 * scale);
  ctx.lineTo(x + 7 * scale, hipY + 3 * scale);
  ctx.lineTo(x + 1.4 * scale, hipY + 3 * scale);
  ctx.lineTo(x, hipY - 2 * scale);
  ctx.lineTo(x - 1.4 * scale, hipY + 3 * scale);
  ctx.lineTo(x - 7 * scale, hipY + 3 * scale);
  ctx.closePath(); ctx.fill();
  // Arms: raised in celebration, pumping while running, spread for a dive.
  const armSwing = Math.sin(p.phase) * 7 * scale * running;
  for (const side of [-1, 1]) {
    let handX;
    let handY;
    if (p.celebrate > 0) { handX = x + side * 13 * scale; handY = shoulderY - 15 * scale; }
    else if (p.diveT > 0) { handX = x + p.diveDir * 20 * scale; handY = shoulderY - 4 * scale + side * 5 * scale; }
    else if (p.role === 'GK') { handX = x + side * 12 * scale; handY = shoulderY + 7 * scale; }
    else { handX = x + side * 10 * scale - armSwing * side; handY = hipY - 3 * scale; }
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 5 * scale;
    ctx.beginPath();
    ctx.moveTo(x + side * 7 * scale, shoulderY + 2 * scale);
    ctx.lineTo((x + side * 7 * scale + handX) / 2, (shoulderY + handY) / 2);
    ctx.stroke();
    ctx.strokeStyle = p.skin;
    ctx.lineWidth = 4 * scale;
    ctx.beginPath();
    ctx.moveTo((x + side * 7 * scale + handX) / 2, (shoulderY + handY) / 2);
    ctx.lineTo(handX, handY);
    ctx.stroke();
  }
  // Torso with sash stripe and number.
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.moveTo(x - 8.6 * scale, shoulderY);
  ctx.lineTo(x + 8.6 * scale, shoulderY);
  ctx.lineTo(x + 7.2 * scale, hipY - 5 * scale);
  ctx.lineTo(x - 7.2 * scale, hipY - 5 * scale);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 5.4 * scale;
  ctx.beginPath();
  ctx.moveTo(x - 10 * scale, shoulderY + 13 * scale);
  ctx.lineTo(x + 10 * scale, shoulderY + 1 * scale);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = p.team === 0 ? '#173042' : '#ffffff';
  ctx.font = `800 ${Math.round(10.5 * scale)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(String(p.num), x, shoulderY + 12.5 * scale);
  // Head and hair.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(x, headY, 6.4 * scale, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath(); ctx.arc(x, headY - 1.6 * scale, 6.4 * scale, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillRect(x - 6.4 * scale, headY - 3.4 * scale, 12.8 * scale, 2.4 * scale);
}
export function drawBall() {
  const b = G.ball;
  const s = project(b.x, b.y);
  const r = 7.6 * s.s;
  const y = s.y - b.z * 7 * s.s - r * 0.7;
  ctx.fillStyle = 'rgba(0,30,12,0.4)';
  ctx.beginPath();
  ctx.ellipse(s.x + 3, s.y + 2, r * (1 - clamp(b.z / 9, 0, 0.5)), r * 0.34, 0, 0, 6.29);
  ctx.fill();
  // Motion trail for a struck ball.
  const speed = Math.hypot(b.vx, b.vy);
  if (!b.owner && speed > 18) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = r * 0.7;
    ctx.beginPath();
    ctx.moveTo(s.x - b.vx * 0.55 * s.s, y - b.vy * 0.3 * s.s);
    ctx.lineTo(s.x, y);
    ctx.stroke();
  }
  const grad = ctx.createRadialGradient(s.x - r * 0.35, y - r * 0.4, r * 0.2, s.x, y, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#c9d2dc');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(s.x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,45,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#173042';
  for (let i = 0; i < 5; i++) {
    const a = b.spin + i * 1.257;
    const px = s.x + Math.cos(a) * r * 0.58;
    const py = y + Math.sin(a) * r * 0.42;
    ctx.beginPath(); ctx.arc(px, py, r * 0.24, 0, 6.29); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(s.x, y, r * 0.3, 0, 6.29); ctx.fill();
}
export function drawParticles() {
  for (const part of G.particles) {
    ctx.save();
    ctx.translate(part.x, part.y);
    ctx.rotate(part.rot);
    ctx.globalAlpha = clamp(part.life / 1.4, 0, 1);
    ctx.fillStyle = part.colour;
    ctx.fillRect(-part.size / 2, -part.size / 4, part.size, part.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
