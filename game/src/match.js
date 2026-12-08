// Match setup and flow: teams, kickoff positions, clock, banners,
// switching the controlled player.
import { statusEl, rnd, dist, TEAMS, SKIN, HAIR, FORMATION, G } from './state.js';
import { ensureAudio, sndWhistle, sndClick } from './audio.js';

// ---------- match setup and flow ----------
export function setupTeams() {
  G.players = [];
  for (let team = 0; team < 2; team++) {
    FORMATION.forEach((f, i) => {
      const dir = TEAMS[team].dir;
      G.players.push({
        team, role: f.role, num: f.num, name: TEAMS[team].names[i],
        homeX: f.x * dir, homeY: f.y,
        x: f.x * dir, y: f.y, vx: 0, vy: 0,
        faceX: dir, faceY: 0, phase: rnd() * 6.28, speedNow: 0,
        skin: SKIN[(i + team * 3) % SKIN.length],
        hair: HAIR[(i * 2 + team) % HAIR.length],
        decideT: rnd() * 0.5, tackleT: 0, diveT: 0, diveDir: 0,
        celebrate: 0, stun: 0,
      });
    });
  }
  G.controlled = G.players.find((p) => p.team === 0 && p.num === 9);
  placeBall(0, 0, null);
}
export function placeBall(x, y, owner) {
  Object.assign(G.ball, { x, y, vx: 0, vy: 0, z: 0, vz: 0, owner, intended: null });
  if (owner) G.ball.lastTouch = owner.team;
}
export function resetPositions(kickoffTeam) {
  for (const p of G.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    p.faceX = TEAMS[p.team].dir; p.faceY = 0; p.celebrate = 0; p.stun = 0;
  }
  const taker = G.players.find((p) => p.team === kickoffTeam && p.num === 9);
  taker.x = -TEAMS[kickoffTeam].dir * 1.2;
  taker.y = 0;
  placeBall(0, 0, taker);
  if (kickoffTeam === 0) G.controlled = taker;
  else switchToNearest();
}
export function startMatch() {
  ensureAudio();
  G.score = [0, 0];
  G.half = 1;
  G.clock = 0;
  G.scorers = [];
  G.stats = { shots: [0, 0], onTarget: [0, 0], fouls: [0, 0], corners: [0, 0], possession: [0, 0] };
  G.stamina = 1;
  G.particles = [];
  TEAMS[0].dir = 1;
  TEAMS[1].dir = -1;
  setupTeams();
  resetPositions(0);
  G.state = 'banner';
  showBanner('KICK OFF', `${TEAMS[0].name} against ${TEAMS[1].name}. Two halves, one lantern.`, 1.6, () => { G.state = 'play'; });
  G.commentary = 'Lantern City get us under way at Lantern Park.';
  sndWhistle(false);
  announce('Kick off. Lantern City against Harbor Rovers.');
}
export function showBanner(text, sub, seconds, after) {
  G.banner = text;
  G.bannerSub = sub;
  G.bannerT = seconds;
  G.afterBanner = after || null;
  if (G.state === 'play') G.state = 'banner';
}
export function announce(text) { statusEl.textContent = text; }
export function matchMinute() {
  const base = G.half === 1 ? 0 : 45;
  return base + (G.clock / G.halfSeconds) * 45;
}
export function clockText() {
  const mins = matchMinute();
  const m = Math.floor(mins);
  const s = Math.floor((mins - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
export function switchToNearest() {
  let best = null;
  let bestD = 1e9;
  for (const p of G.players) {
    if (p.team !== 0 || p.role === 'GK') continue;
    const d = dist(p.x, p.y, G.ball.x, G.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  G.controlled = best;
}
export function switchPlayer() {
  const field = G.players.filter((p) => p.team === 0 && p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, G.ball.x, G.ball.y) - dist(b.x, b.y, G.ball.x, G.ball.y));
  const i = field.indexOf(G.controlled);
  G.controlled = field[(i + 1) % field.length];
  sndClick();
}
