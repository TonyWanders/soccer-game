// Ball actions: kicks, passes, shots, tackles, goals and restarts
// (throw-ins, corners, goal kicks, free kicks).
import { W, rnd, clamp, dist, len, PX, PY, GOAL_HALF, TEAMS, G } from './state.js';
import { noiseBurst, sndWhistle, sndKick, sndCheer } from './audio.js';
import { moveInput } from './input.js';
import { placeBall, resetPositions, showBanner, announce, matchMinute } from './match.js';

// ---------- ball actions ----------
export function kickBall(owner, tx, ty, speed, lift) {
  const dx = tx - G.ball.x;
  const dy = ty - G.ball.y;
  const l = len(dx, dy);
  G.ball.vx = dx / l * speed;
  G.ball.vy = dy / l * speed;
  G.ball.vz = lift || 0;
  G.ball.owner = null;
  G.ball.lastTouch = owner.team;
  owner.faceX = dx / l;
  owner.faceY = dy / l;
  sndKick(clamp(speed / 42, 0.15, 1));
}
export function passTo(from, target, through) {
  const lead = through ? 7 : 2.2;
  const tx = target.x + target.vx * 0.35 + TEAMS[from.team].dir * lead * (through ? 1 : 0.25);
  const ty = target.y + target.vy * 0.35;
  const d = dist(G.ball.x, G.ball.y, tx, ty);
  kickBall(from, tx, ty, clamp(13 + d * 0.75, 15, 34), through ? 2.2 : 0.6);
  G.ball.intended = target;
  G.commentary = through
    ? `${from.name} slides it through for ${target.name}.`
    : `${from.name} finds ${target.name}.`;
}
export function passToward(wx, wy, through) {
  const owner = G.ball.owner;
  if (!owner || owner.team !== 0) return;
  let best = null;
  let bestScore = -1e9;
  for (const p of G.players) {
    if (p.team !== 0 || p === owner || p.role === 'GK') continue;
    const dx = p.x - owner.x;
    const dy = p.y - owner.y;
    const d = len(dx, dy);
    const aim = (dx / d) * (wx - owner.x) + (dy / d) * (wy - owner.y);
    const score = aim - d * 0.12 + (p.x * TEAMS[0].dir) * 0.05;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  if (best) passTo(owner, best, through);
}
export function userPass(through) {
  const owner = G.ball.owner;
  if (!owner || owner.team !== 0) { userTackle(); return; }
  const input = moveInput();
  const dir = TEAMS[0].dir;
  const wx = owner.x + (input.active ? input.x * 30 : dir * 30);
  const wy = owner.y + (input.active ? input.y * 30 : 0);
  passToward(wx, wy, through);
}
export function shoot(from, power, aimY) {
  const dir = TEAMS[from.team].dir;
  const gx = dir * (PX + 2);
  const gy = clamp(aimY, -GOAL_HALF + 0.4, GOAL_HALF - 0.4);
  const speed = 26 + power * 22;
  kickBall(from, gx, gy, speed, 1.5 + power * 5.5);
  G.ball.intended = null;
  G.ball.shooter = from;
  G.stats.shots[from.team]++;
  G.commentary = `${from.name} lets fly.`;
}
export function releaseShot() {
  G.charging = false;
  const owner = G.ball.owner;
  if (G.state !== 'play' || !owner || owner.team !== 0) { G.power = 0; return; }
  const input = moveInput();
  const aimY = clamp(owner.y * 0.25 + (input.active ? input.y * 5 : (owner.y > 0 ? -3 : 3)), -4.2, 4.2);
  shoot(owner, 0.35 + G.power * 0.65, aimY);
  G.power = 0;
}
export function userTackle() {
  const p = G.controlled;
  if (!p || p.tackleT > 0) return;
  p.tackleT = 0.55;
  attemptTackle(p, true);
}
export function attemptTackle(p, isUser) {
  const owner = G.ball.owner;
  if (!owner || owner.team === p.team) return;
  const d = dist(p.x, p.y, owner.x, owner.y);
  if (d > 3.4) return;
  const foulChance = isUser ? 0.14 : 0.1;
  if (rnd() < foulChance) {
    G.stats.fouls[p.team]++;
    owner.stun = 0.7;
    sndWhistle(false);
    G.commentary = `Foul by ${p.name}. Free kick to ${TEAMS[owner.team].name}.`;
    placeBall(owner.x, owner.y, owner);
    G.restartT = 0.9;
    return;
  }
  if (rnd() < (isUser ? 0.78 : 0.62)) {
    placeBall(owner.x, owner.y, p);
    if (p.team === 0) G.controlled = p;
    G.commentary = `${p.name} wins it back cleanly.`;
    noiseBurst(0.12, 0.06, 500);
  } else {
    p.stun = 0.45;
    G.commentary = `${owner.name} rides the challenge.`;
  }
}
export function goalScored(team) {
  G.score[team]++;
  const scorer = G.ball.shooter || G.players.find((p) => p.team === team && p.num === 9);
  G.scorers.push({ team, name: scorer.name, minute: Math.max(1, Math.round(matchMinute())) });
  G.stats.onTarget[team]++;
  scorer.celebrate = 3;
  for (const p of G.players) if (p.team === team) p.celebrate = Math.max(p.celebrate, 2.2);
  G.crowdPulse = 1;
  G.shake = 0.35;
  spawnConfetti(team === 0 ? '#f5a623' : '#c62f4d');
  sndCheer();
  sndWhistle(false);
  const line = team === 0 ? 'The lanterns flare amber around Lantern Park.' : 'The away end erupts behind the goal.';
  G.commentary = `Goal. ${scorer.name} scores for ${TEAMS[team].name}.`;
  announce(`Goal for ${TEAMS[team].name}. Score ${G.score[0]} to ${G.score[1]}.`);
  G.state = 'banner';
  showBanner('GOAL', `${scorer.name} scores. ${TEAMS[0].short} ${G.score[0]} - ${G.score[1]} ${TEAMS[1].short}. ${line}`, 2.8, () => {
    resetPositions(1 - team);
    G.state = 'play';
    sndWhistle(false);
  });
}
export function spawnConfetti(colour) {
  for (let i = 0; i < 150; i++) {
    G.particles.push({
      x: rnd() * W, y: -20 - rnd() * 240,
      vx: (rnd() - 0.5) * 60, vy: 70 + rnd() * 130,
      size: 3 + rnd() * 6, rot: rnd() * 6.28, vr: (rnd() - 0.5) * 8,
      colour: [colour, '#ffffff', '#ffd23f', '#2ee6a8'][i % 4],
      life: 3.4,
    });
  }
}
export function outOfPlay(kind, team) {
  // team receives the restart
  sndWhistle(false);
  const takers = G.players.filter((p) => p.team === team && p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, G.ball.x, G.ball.y) - dist(b.x, b.y, G.ball.x, G.ball.y));
  const taker = takers[0];
  if (kind === 'throw') {
    const y = G.ball.y > 0 ? PY - 0.6 : -PY + 0.6;
    taker.x = clamp(G.ball.x, -PX + 2, PX - 2);
    taker.y = y;
    placeBall(taker.x, taker.y, taker);
    G.commentary = `Throw-in to ${TEAMS[team].name}.`;
  } else if (kind === 'corner') {
    G.stats.corners[team]++;
    const dir = TEAMS[team].dir;
    taker.x = dir * (PX - 1.2);
    taker.y = G.ball.y > 0 ? PY - 1.2 : -PY + 1.2;
    placeBall(taker.x, taker.y, taker);
    G.commentary = `Corner to ${TEAMS[team].name}. Bodies into the box.`;
  } else {
    const gk = G.players.find((p) => p.team === team && p.role === 'GK');
    gk.x = -TEAMS[team].dir * (PX - 7);
    gk.y = 0;
    placeBall(gk.x, gk.y, gk);
    G.commentary = `Goal kick. ${gk.name} will launch it long.`;
  }
  if (team === 0 && G.ball.owner && G.ball.owner.role !== 'GK') G.controlled = G.ball.owner;
  G.restartT = 0.85;
}
