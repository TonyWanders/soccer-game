// Deterministic screenshot scenes for the entry dossier.
import { PX, TEAMS, G } from './state.js';
import { setupTeams, placeBall, resetPositions } from './match.js';
import { spawnConfetti } from './ball.js';

// ---------- deterministic screenshot scenes ----------
export function setPlayer(team, num, x, y, speed) {
  const p = G.players.find((q) => q.team === team && q.num === num);
  p.x = x; p.y = y;
  p.speedNow = speed || 0;
  p.faceX = TEAMS[team].dir;
  return p;
}
export function shotScene(name) {
  TEAMS[0].dir = 1;
  TEAMS[1].dir = -1;
  setupTeams();
  G.state = 'play';
  G.diff = 1;
  if (name === 'menu') {
    G.state = 'menu';
    resetPositions(0);
    return;
  }
  if (name === 'action') {
    G.half = 2;
    G.clock = G.halfSeconds * 0.4;
    G.score = [1, 1];
    G.commentary = 'Kofi Mensah drives at the heart of the Harbor defence.';
    // Lantern City attacking right, ball at the winger's feet near the box.
    setPlayer(0, 1, -47, 2); setPlayer(0, 4, -22, -15, 6); setPlayer(0, 5, -18, 14, 5);
    setPlayer(0, 8, 2, -19, 9); setPlayer(0, 10, 12, 17, 10);
    const carrier = setPlayer(0, 11, 27, 8, 13);
    setPlayer(0, 9, 36, -4, 11);
    setPlayer(1, 1, 49.5, 1); setPlayer(1, 4, 38, -9, 8); setPlayer(1, 5, 40, 10, 7);
    setPlayer(1, 8, 20, -13, 10); setPlayer(1, 10, 24, 19, 9);
    setPlayer(1, 9, 4, -7, 6); setPlayer(1, 11, 8, 12, 6);
    G.controlled = carrier;
    placeBall(carrier.x + 1.4, carrier.y, carrier);
    G.stamina = 0.72;
    return;
  }
  if (name === 'goal') {
    G.half = 2;
    G.clock = G.halfSeconds * 0.74;
    G.score = [2, 1];
    G.commentary = 'Goal. Sam Whitlock scores for Lantern City.';
    setPlayer(0, 1, -47, 0); setPlayer(0, 4, -24, -14, 4); setPlayer(0, 5, -20, 15, 4);
    setPlayer(0, 8, 8, -18, 8); setPlayer(0, 10, 22, 18, 8);
    const scorer = setPlayer(0, 9, 41, 6, 0);
    setPlayer(0, 11, 34, -8, 9);
    const gk = setPlayer(1, 1, 48.5, -4, 0);
    gk.diveT = 0.7; gk.diveDir = -1;
    setPlayer(1, 4, 39, -11, 5); setPlayer(1, 5, 42, 13, 5);
    setPlayer(1, 8, 18, -12, 6); setPlayer(1, 10, 26, 16, 6);
    setPlayer(1, 9, 2, -6, 3); setPlayer(1, 11, 6, 10, 3);
    for (const p of G.players) if (p.team === 0) p.celebrate = 2.5;
    G.controlled = scorer;
    placeBall(PX + 2.2, 2.6, null);
    G.ball.vx = 3; G.ball.vy = 0.5; G.ball.z = 0.6;
    G.state = 'banner';
    G.banner = 'GOAL';
    G.bannerSub = 'Sam Whitlock scores. LAN 2 - 1 HAR. The lanterns flare amber.';
    G.bannerT = 99;
    G.afterBanner = null;
    G.crowdPulse = 1;
    spawnConfetti('#f5a623');
    for (const part of G.particles) part.y += 260;
    return;
  }
  if (name === 'fulltime') {
    G.half = 2;
    G.clock = G.halfSeconds;
    G.score = [3, 2];
    G.stats = { shots: [11, 9], onTarget: [6, 5], fouls: [4, 6], corners: [5, 3], possession: [58, 42] };
    G.scorers = [
      { team: 0, name: 'Kofi Mensah', minute: 23 },
      { team: 1, name: 'Elio Riva', minute: 41 },
      { team: 0, name: 'Sam Whitlock', minute: 67 },
      { team: 0, name: 'Kofi Mensah', minute: 78 },
      { team: 1, name: 'Owen Hart', minute: 86 },
    ];
    G.commentary = 'Full time at Lantern Park.';
    resetPositions(0);
    for (const p of G.players) if (p.team === 0) p.celebrate = 2;
    G.state = 'fulltime';
    spawnConfetti('#f5a623');
    for (const part of G.particles) part.y += 200;
    return;
  }
  resetPositions(0);
}
