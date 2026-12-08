// Shared state: canvas, pitch constants, teams, formation, difficulty
// and the single mutable game object every module reads and writes.
// Lantern League: an original 7-a-side soccer game under the floodlights.
// You lead Lantern City (amber and teal) against Harbor Rovers (crimson).
// A full match: two halves, kickoffs, throw-ins, corners, goal kicks,
// fouls and free kicks, goalkeepers who dive, pressing AI, a clock that
// runs to full time, and a results screen with the match story in numbers.
// Everything is drawn and sounded in code: no images, no network, offline.

export const canvas = document.getElementById('game');
export const ctx = canvas.getContext('2d');
export const statusEl = document.getElementById('status');
export const W = 1280;
export const H = 720;
export const params = new URLSearchParams(location.search);
export const SHOT = params.get('shot') || '';
export let seed = Number(params.get('seed') || 7) >>> 0;
export function rnd() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
export function len(x, y) { return Math.hypot(x, y) || 1; }

// Pitch coordinates: metres, x along the pitch, y across it.
export const PX = 52.5;
export const PY = 34;
export const GOAL_HALF = 4.6;
export const TEAMS = [
  {
    name: 'Lantern City', short: 'LAN', shirt: '#f5a623', shirt2: '#0e7c86',
    shorts: '#123a4a', socks: '#f5a623', gk: '#2ee6a8', dir: 1,
    names: ['Ivo Maren', 'Tomas Vale', 'Rui Costa', 'Ben Okafor', 'Leo Brandt', 'Sam Whitlock', 'Kofi Mensah'],
  },
  {
    name: 'Harbor Rovers', short: 'HAR', shirt: '#c62f4d', shirt2: '#f4f1e8',
    shorts: '#f4f1e8', socks: '#c62f4d', gk: '#ffd23f', dir: -1,
    names: ['Pavel Orin', 'Marco Senn', 'Dario Lenz', 'Yusuf Ade', 'Nils Berg', 'Owen Hart', 'Elio Riva'],
  },
];
export const SKIN = ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#6b4423', '#a9713f', '#ffdbac'];
export const HAIR = ['#191410', '#3a2415', '#6e4a1f', '#111111', '#8a6d3b', '#2b2b2b', '#4a2c14'];
// 1-2-2-2 formation anchors, in the team's own attacking direction.
export const FORMATION = [
  { role: 'GK', x: -49, y: 0, num: 1 },
  { role: 'DF', x: -34, y: -13, num: 4 },
  { role: 'DF', x: -34, y: 13, num: 5 },
  { role: 'MF', x: -14, y: -16, num: 8 },
  { role: 'MF', x: -14, y: 16, num: 10 },
  { role: 'FW', x: 6, y: -9, num: 9 },
  { role: 'FW', x: 6, y: 9, num: 11 },
];
export const DIFFS = [
  { name: 'Amateur', aiSpeed: 0.82, press: 0.55, shot: 0.7, react: 0.55 },
  { name: 'Pro', aiSpeed: 0.97, press: 0.85, shot: 0.92, react: 0.8 },
  { name: 'Legend', aiSpeed: 1.1, press: 1.15, shot: 1.12, react: 1.05 },
];

export const G = {
  state: 'menu', // menu, play, banner, pause, fulltime
  diff: 1,
  half: 1,
  halfSeconds: 90,
  clock: 0,
  score: [0, 0],
  players: [],
  ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, intended: null, spin: 0 },
  controlled: null,
  banner: '', bannerSub: '', bannerT: 0, afterBanner: null,
  commentary: 'Welcome to Lantern Park. The floodlights are humming.',
  stats: { shots: [0, 0], onTarget: [0, 0], fouls: [0, 0], corners: [0, 0], possession: [0, 0] },
  scorers: [],
  particles: [],
  power: 0, charging: false,
  stamina: 1,
  time: 0,
  kickoffTeam: 0,
  restartT: 0,
  muted: false,
  crowdPulse: 0,
  shake: 0,
};
