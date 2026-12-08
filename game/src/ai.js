// Artificial intelligence: formation anchors, pressing, the ball
// owner's decisions, goalkeepers, and the user's own player.
import { rnd, clamp, lerp, dist, len, PX, PY, GOAL_HALF, TEAMS, DIFFS, G } from './state.js';
import { keys, moveInput } from './input.js';
import { passTo, shoot, attemptTackle } from './ball.js';

// ---------- artificial intelligence ----------
export function anchorFor(p) {
  const dir = TEAMS[p.team].dir;
  const ballPush = clamp(G.ball.x * dir, -40, 40);
  let x = p.homeX + dir * ballPush * (p.role === 'GK' ? 0.06 : 0.34);
  let y = p.homeY + G.ball.y * (p.role === 'GK' ? 0.12 : 0.22);
  const attacking = G.ball.owner && G.ball.owner.team === p.team;
  if (attacking && p.role === 'FW') x += dir * 9;
  if (attacking && p.role === 'MF') x += dir * 5;
  if (!attacking && p.role === 'DF') x -= dir * 3;
  return { x: clamp(x, -PX + 2, PX - 2), y: clamp(y, -PY + 2, PY - 2) };
}
export function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = len(dx, dy);
  if (d < 0.4) { p.vx *= 0.7; p.vy *= 0.7; return; }
  const want = Math.min(speed, d * 2.2);
  p.vx = lerp(p.vx, dx / d * want, 1 - Math.exp(-dt * 7));
  p.vy = lerp(p.vy, dy / d * want, 1 - Math.exp(-dt * 7));
}
export function nearestOpponent(p) {
  let best = null;
  let bestD = 1e9;
  for (const q of G.players) {
    if (q.team === p.team) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bestD) { bestD = d; best = q; }
  }
  return { player: best, d: bestD };
}
export function aiOwner(p, dt) {
  const diff = DIFFS[G.diff];
  const dir = TEAMS[p.team].dir;
  const goalX = dir * PX;
  const toGoal = dist(p.x, p.y, goalX, 0);
  const pressure = nearestOpponent(p).d;
  p.decideT -= dt;
  // Goalkeepers distribute quickly.
  if (p.role === 'GK') {
    if (p.decideT <= 0) {
      const mates = G.players.filter((q) => q.team === p.team && q.role !== 'GK');
      const target = mates[Math.floor(rnd() * mates.length)];
      passTo(p, target, rnd() < 0.4);
      p.decideT = 0.6;
    }
    return;
  }
  if (p.decideT <= 0) {
    p.decideT = 0.35 + rnd() * 0.45;
    const shootRange = p.team === 1 ? 30 * diff.shot : 29;
    if (toGoal < shootRange && Math.abs(p.y) < 24 && rnd() < 0.72) {
      const aim = (rnd() < 0.5 ? -1 : 1) * (2.2 + rnd() * 1.9);
      shoot(p, clamp(0.45 + toGoal / 55, 0.5, 1), aim);
      return;
    }
    if (pressure < 7.5 || rnd() < 0.24) {
      const mates = G.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
      mates.sort((a, b) => (b.x * dir - Math.abs(b.y) * 0.3) - (a.x * dir - Math.abs(a.y) * 0.3));
      const pick = mates[Math.floor(rnd() * Math.min(3, mates.length))];
      if (pick) { passTo(p, pick, rnd() < 0.3); return; }
    }
  }
  // Dribble: head for goal, veering away from the nearest marker.
  const marker = nearestOpponent(p).player;
  let tx = goalX;
  let ty = clamp(p.y * 0.35, -14, 14);
  if (marker && pressure < 9) {
    ty += (p.y >= marker.y ? 9 : -9);
    tx = p.x + dir * 16;
  }
  const base = p.team === 1 ? 12.6 * diff.aiSpeed : 12.2;
  moveToward(p, tx, clamp(ty, -PY + 3, PY - 3), base * (pressure < 5 ? 0.86 : 1), dt);
}
export function aiPlayer(p, dt) {
  const diff = DIFFS[G.diff];
  const owner = G.ball.owner;
  const isUser = p === G.controlled && p.team === 0;
  if (isUser) return;
  if (owner === p) { aiOwner(p, dt); return; }
  const baseSpeed = (p.team === 1 ? 12.4 * diff.aiSpeed : 12.0);
  if (p.role === 'GK') {
    const dir = TEAMS[p.team].dir;
    const gx = -dir * (PX - 2.6);
    const gy = clamp(G.ball.y * 0.42, -GOAL_HALF - 1, GOAL_HALF + 1);
    moveToward(p, gx, gy, 13 * (p.team === 1 ? diff.react : 1), dt);
    return;
  }
  const myTeamHasBall = owner && owner.team === p.team;
  const loose = !owner;
  // Closest one or two chasers hunt the ball; the rest hold shape.
  const mates = G.players.filter((q) => q.team === p.team && q.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, G.ball.x, G.ball.y) - dist(b.x, b.y, G.ball.x, G.ball.y));
  const rank = mates.indexOf(p);
  const pressCount = p.team === 1 ? (diff.press > 1 ? 2 : 1) : 1;
  if ((loose && rank === 0) || (!myTeamHasBall && owner && rank < pressCount)) {
    const lead = owner ? 0.32 : 0.18;
    moveToward(p, G.ball.x + G.ball.vx * lead, G.ball.y + G.ball.vy * lead, baseSpeed * 1.04, dt);
    if (owner && owner.team !== p.team && dist(p.x, p.y, owner.x, owner.y) < 3.1 && p.tackleT <= 0) {
      p.tackleT = 0.8;
      attemptTackle(p, false);
    }
    return;
  }
  if (G.ball.intended === p) {
    moveToward(p, G.ball.x + G.ball.vx * 0.25, G.ball.y + G.ball.vy * 0.25, baseSpeed, dt);
    return;
  }
  const a = anchorFor(p);
  moveToward(p, a.x, a.y, baseSpeed * 0.82, dt);
}
export function userPlayer(p, dt) {
  const input = moveInput();
  const sprinting = (keys.has('shift')) && G.stamina > 0.02 && input.active;
  if (sprinting) G.stamina = clamp(G.stamina - dt * 0.24, 0, 1);
  else G.stamina = clamp(G.stamina + dt * 0.11, 0, 1);
  const hasBall = G.ball.owner === p;
  const speed = (sprinting ? 17.5 : 13.2) * (hasBall ? 0.92 : 1);
  if (input.active) {
    p.vx = lerp(p.vx, input.x * speed, 1 - Math.exp(-dt * 9));
    p.vy = lerp(p.vy, input.y * speed, 1 - Math.exp(-dt * 9));
  } else {
    p.vx *= Math.exp(-dt * 7);
    p.vy *= Math.exp(-dt * 7);
  }
  if (G.charging) G.power = clamp(G.power + dt * 1.5, 0, 1);
}
