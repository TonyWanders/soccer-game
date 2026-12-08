// Lantern League entry point: wires the modules together, owns the
// render loop and boots either a screenshot scene or the menu.
import { canvas, ctx, W, H, SHOT, rnd, clamp, G } from './state.js';
import { setupTeams, resetPositions } from './match.js';
import { update } from './sim.js';
import { drawStadium, drawPitch, drawPlayer, drawBall, drawParticles } from './render.js';
import { drawHUD, drawBanner, drawMenu, drawFullTime } from './hud.js';
import { shotScene } from './scenes.js';

// ---------- render loop ----------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();
function draw() {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  if (G.shake > 0 && !SHOT) ctx.translate((rnd() - 0.5) * 7, (rnd() - 0.5) * 5);
  drawStadium();
  drawPitch();
  const sorted = [...G.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(p);
  drawBall();
  drawParticles();
  drawHUD();
  drawBanner();
  drawMenu();
  drawFullTime();
  // Gentle vignette to seat the floodlit scene.
  const vig = ctx.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(3,5,20,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}
if (SHOT) {
  shotScene(SHOT);
  G.time = 12.5;
  draw();
  // A few frames so fonts and layout settle before the screenshot.
  let frames = 0;
  const tick = () => { draw(); if (++frames < 8) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
} else {
  setupTeams();
  resetPositions(0);
  G.state = 'menu';
  let last = performance.now();
  const loop = (now) => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
