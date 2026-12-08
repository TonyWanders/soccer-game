// Input: keyboard and mouse listeners, movement keys, menu clicks.
import { canvas, W, H, dist, len, G } from './state.js';
import { ensureAudio, sndClick, silenceAudio } from './audio.js';
import { setupTeams, startMatch, switchPlayer } from './match.js';
import { passToward, userPass, releaseShot, userTackle } from './ball.js';
import { screenToPitch } from './render.js';

// ---------- input ----------
export const keys = new Set();
export const mouse = { x: W / 2, y: H / 2, down: false };
export function canvasPos(event) {
  const r = canvas.getBoundingClientRect();
  return { x: (event.clientX - r.left) * W / r.width, y: (event.clientY - r.top) * H / r.height };
}
addEventListener('keydown', (event) => {
  ensureAudio();
  const k = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) event.preventDefault();
  if (event.repeat) return;
  keys.add(k);
  handleKeyPress(k);
});
addEventListener('keyup', (event) => {
  const k = event.key.toLowerCase();
  keys.delete(k);
  if (k === ' ' && G.charging) releaseShot();
});
canvas.addEventListener('mousemove', (event) => { Object.assign(mouse, canvasPos(event)); });
canvas.addEventListener('mousedown', (event) => {
  ensureAudio();
  Object.assign(mouse, canvasPos(event));
  mouse.down = true;
  handleClick(mouse.x, mouse.y);
});
addEventListener('mouseup', () => { mouse.down = false; });
export function moveInput() {
  let x = 0;
  let y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  const l = len(x, y);
  return { x: x / l, y: y / l, active: x !== 0 || y !== 0 };
}
export function handleKeyPress(k) {
  if (k === 'm') { G.muted = !G.muted; if (G.muted) silenceAudio(); return; }
  if (G.state === 'menu') {
    if (k === '1') G.diff = 0;
    if (k === '2') G.diff = 1;
    if (k === '3') G.diff = 2;
    if (k === 'enter' || k === ' ') startMatch();
    return;
  }
  if (G.state === 'fulltime') {
    if (k === 'enter' || k === 'r') { G.state = 'menu'; setupTeams(); }
    return;
  }
  if (k === 'p' || k === 'escape') {
    if (G.state === 'play') G.state = 'pause';
    else if (G.state === 'pause') G.state = 'play';
    return;
  }
  if (G.state !== 'play') return;
  if (k === 'j' || k === 'x') userPass(false);
  if (k === 'l' || k === 'c') userPass(true);
  if (k === 'k' || k === 'z') userTackle();
  if (k === 'q' || k === 'tab') switchPlayer();
  if (k === ' ') { G.charging = true; G.power = 0; }
}
export function handleClick(x, y) {
  if (G.state === 'menu') {
    for (let i = 0; i < 3; i++) {
      if (x > 118 + i * 168 && x < 268 + i * 168 && y > 452 && y < 506) { G.diff = i; sndClick(); return; }
    }
    if (x > 118 && x < 392 && y > 530 && y < 592) { startMatch(); return; }
    return;
  }
  if (G.state === 'fulltime') {
    if (x > 490 && x < 790 && y > 560 && y < 622) { G.state = 'menu'; setupTeams(); }
    return;
  }
  if (G.state !== 'play') return;
  const w = screenToPitch(x, y);
  if (G.ball.owner && G.ball.owner.team === 0) {
    passToward(w.x, w.y, false);
  } else {
    let best = null;
    let bestD = 1e9;
    for (const p of G.players) {
      if (p.team !== 0 || p.role === 'GK') continue;
      const d = dist(p.x, p.y, w.x, w.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best) G.controlled = best;
  }
}
