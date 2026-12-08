// Simulation: the per-frame update of players, ball physics,
// restarts, clock and match state.
import { H, rnd, clamp, dist, PX, PY, GOAL_HALF, TEAMS, DIFFS, G } from './state.js';
import { noiseBurst, sndWhistle, sndCheer, sndPost } from './audio.js';
import { placeBall, resetPositions, showBanner, announce } from './match.js';
import { goalScored, outOfPlay } from './ball.js';
import { aiPlayer, userPlayer } from './ai.js';

// ---------- simulation ----------
export function update(dt) {
  G.time += dt;
  for (const part of G.particles) {
    part.x += part.vx * dt;
    part.y += part.vy * dt;
    part.vy += 26 * dt;
    part.rot += part.vr * dt;
    part.life -= dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0 && p.y < H + 30);
  G.crowdPulse = Math.max(0, G.crowdPulse - dt * 0.35);
  G.shake = Math.max(0, G.shake - dt);
  if (G.state === 'banner') {
    G.bannerT -= dt;
    for (const p of G.players) {
      p.celebrate = Math.max(0, p.celebrate - dt);
      p.phase += dt * (p.celebrate > 0 ? 9 : 2);
    }
    if (G.bannerT <= 0 && G.afterBanner) {
      const after = G.afterBanner;
      G.afterBanner = null;
      after();
    }
    return;
  }
  if (G.state !== 'play') return;
  G.clock += dt;
  if (G.clock >= G.halfSeconds) {
    if (G.half === 1) {
      G.half = 2;
      G.clock = 0;
      G.state = 'banner';
      sndWhistle(true);
      showBanner('HALF TIME', `${TEAMS[0].short} ${G.score[0]} - ${G.score[1]} ${TEAMS[1].short}. Harbor Rovers kick off the second half.`, 2.6, () => {
        for (const p of G.players) { p.homeX = -p.homeX; }
        TEAMS[0].dir = -1;
        TEAMS[1].dir = 1;
        resetPositions(1);
        G.state = 'play';
        sndWhistle(false);
      });
      G.commentary = 'Half time. Lanterns lit, tactics whispered.';
      return;
    }
    G.state = 'fulltime';
    sndWhistle(true);
    sndCheer();
    G.commentary = 'Full time at Lantern Park.';
    announce(`Full time. Lantern City ${G.score[0]}, Harbor Rovers ${G.score[1]}.`);
    return;
  }
  if (G.restartT > 0) G.restartT -= dt;
  const owner = G.ball.owner;
  if (owner) G.stats.possession[owner.team] += dt;
  for (const p of G.players) {
    p.tackleT = Math.max(0, p.tackleT - dt);
    p.diveT = Math.max(0, p.diveT - dt);
    p.stun = Math.max(0, p.stun - dt);
    p.celebrate = Math.max(0, p.celebrate - dt);
    if (p.stun > 0) { p.vx *= 0.8; p.vy *= 0.8; }
    else if (p === G.controlled && p.team === 0) userPlayer(p, dt);
    else aiPlayer(p, dt);
    p.x = clamp(p.x + p.vx * dt, -PX - 3, PX + 3);
    p.y = clamp(p.y + p.vy * dt, -PY - 2, PY + 2);
    p.speedNow = Math.hypot(p.vx, p.vy);
    p.phase += dt * (2 + p.speedNow * 0.85);
    if (p.speedNow > 1.2) {
      p.faceX = p.vx / p.speedNow;
      p.faceY = p.vy / p.speedNow;
    }
  }
  updateBall(dt);
}
export function updateBall(dt) {
  const ball = G.ball;
  if (ball.owner) {
    const o = ball.owner;
    const ahead = 1.15 + o.speedNow * 0.05;
    ball.x = o.x + o.faceX * ahead;
    ball.y = o.y + o.faceY * ahead;
    ball.z = 0;
    ball.spin += o.speedNow * dt * 1.4;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 22 * dt;
  if (ball.z < 0) { ball.z = 0; ball.vz = Math.abs(ball.vz) > 3 ? -ball.vz * 0.42 : 0; }
  const friction = ball.z > 0.1 ? 0.12 : 0.85;
  ball.vx *= Math.exp(-dt * friction);
  ball.vy *= Math.exp(-dt * friction);
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 1.2;
  // Goalkeeper saves and catches.
  for (const p of G.players) {
    if (p.role !== 'GK') continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    const speed = Math.hypot(ball.vx, ball.vy);
    const towardGoal = Math.sign(ball.vx) === -TEAMS[p.team].dir;
    if (d < 3.6 && speed > 15 && towardGoal && ball.lastTouch !== p.team) {
      p.diveT = 0.7;
      p.diveDir = ball.y >= p.y ? 1 : -1;
      const diff = DIFFS[G.diff];
      const saveChance = p.team === 1 ? 0.62 * diff.react : 0.72;
      if (rnd() < saveChance) {
        G.stats.onTarget[1 - p.team]++;
        if (speed < 27 && rnd() < 0.45) {
          placeBall(p.x, p.y, p);
          p.decideT = 0.8;
          G.commentary = `Held by ${p.name}. Safe hands.`;
        } else {
          ball.vx = TEAMS[p.team].dir * (10 + rnd() * 8);
          ball.vy = (ball.y >= 0 ? 1 : -1) * (8 + rnd() * 9);
          ball.vz = 4;
          ball.lastTouch = p.team;
          ball.shooter = null;
          G.commentary = `What a save by ${p.name}.`;
        }
        noiseBurst(0.15, 0.08, 900);
        return;
      }
    }
  }
  // Posts.
  for (const gx of [-PX, PX]) {
    for (const gy of [-GOAL_HALF, GOAL_HALF]) {
      if (dist(ball.x, ball.y, gx, gy) < 0.75 && Math.abs(ball.vx) > 6) {
        ball.vx = -ball.vx * 0.55;
        ball.vy += (ball.y > gy ? 4 : -4);
        sndPost();
        G.commentary = 'Off the post. The whole ground gasps.';
      }
    }
  }
  // Goals and goal lines.
  if (Math.abs(ball.x) > PX + 0.4) {
    if (Math.abs(ball.y) < GOAL_HALF) {
      const scoringTeam = ball.x > 0 ? (TEAMS[0].dir > 0 ? 0 : 1) : (TEAMS[0].dir < 0 ? 0 : 1);
      ball.x = clamp(ball.x, -PX - 2.4, PX + 2.4);
      ball.vx *= 0.2;
      goalScored(scoringTeam);
      return;
    }
    const defendingTeam = ball.x > 0 ? (TEAMS[0].dir > 0 ? 1 : 0) : (TEAMS[0].dir < 0 ? 1 : 0);
    if (ball.lastTouch === defendingTeam) outOfPlay('corner', 1 - defendingTeam);
    else outOfPlay('goalkick', defendingTeam);
    return;
  }
  if (Math.abs(ball.y) > PY + 0.4) {
    outOfPlay('throw', 1 - ball.lastTouch);
    return;
  }
  // Pickups and interceptions.
  const speed = Math.hypot(ball.vx, ball.vy);
  for (const p of G.players) {
    if (p.stun > 0) continue;
    const reach = ball.intended === p ? 2.5 : 1.9;
    if (dist(p.x, p.y, ball.x, ball.y) < reach && ball.z < 2.4) {
      if (speed > 30 && ball.intended !== p && rnd() < 0.65) continue;
      placeBall(p.x, p.y, p);
      ball.shooter = null;
      if (p.team === 0 && p.role !== 'GK') G.controlled = p;
      if (p.role === 'GK') p.decideT = 0.7;
      return;
    }
  }
  if (speed < 1.6) {
    // A dead loose ball: nearest player collects it through AI chasing.
    ball.vx = 0;
    ball.vy = 0;
  }
}
