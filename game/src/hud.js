// Heads-up display and screens: score bug, clock, minimap, banner,
// menu and full-time results.
import { ctx, W, H, SHOT, PX, PY, TEAMS, DIFFS, G } from './state.js';
import { clockText } from './match.js';

// ---------- heads-up display and screens ----------
export function panel(x, y, w, h, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}
export function drawHUD() {
  if (G.state === 'menu') return;
  // Score bug.
  panel(22, 46, 318, 58, 12, 'rgba(10,16,38,0.97)');
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(22, 46, 10, 58);
  ctx.fillStyle = '#c62f4d';
  ctx.fillRect(330, 46, 10, 58);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].short}  ${G.score[0]} - ${G.score[1]}  ${TEAMS[1].short}`, 181, 76);
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`${clockText()}   ${G.half === 1 ? '1ST HALF' : '2ND HALF'}`, 181, 96);
  // Difficulty, stamina, controlled player.
  panel(W - 252, 46, 230, 58, 12, 'rgba(10,16,38,0.95)');
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(DIFFS[G.diff].name.toUpperCase(), W - 137, 68);
  ctx.fillStyle = '#33406e';
  ctx.fillRect(W - 222, 80, 170, 10);
  ctx.fillStyle = G.stamina > 0.3 ? '#2ee6a8' : '#ff5964';
  ctx.fillRect(W - 222, 80, 170 * G.stamina, 10);
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = '#aeb8e8';
  ctx.fillText('SPRINT STAMINA', W - 137, 101);
  if (G.controlled) {
    ctx.textAlign = 'left';
    ctx.font = '800 15px system-ui, sans-serif';
    const label = `#${G.controlled.num} ${G.controlled.name}`;
    const w = ctx.measureText(label).width + 26;
    panel(22, 112, w, 30, 9, 'rgba(10,16,38,0.78)');
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(label, 35, 133);
  }
  // Shot power.
  if (G.charging) {
    panel(W / 2 - 130, H - 92, 260, 30, 10, 'rgba(10,16,38,0.85)');
    ctx.fillStyle = '#33406e';
    ctx.fillRect(W / 2 - 112, H - 82, 224, 11);
    const grad = ctx.createLinearGradient(W / 2 - 112, 0, W / 2 + 112, 0);
    grad.addColorStop(0, '#2ee6a8');
    grad.addColorStop(0.65, '#ffd23f');
    grad.addColorStop(1, '#ff5964');
    ctx.fillStyle = grad;
    ctx.fillRect(W / 2 - 112, H - 82, 224 * G.power, 11);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOT POWER', W / 2, H - 66);
  }
  // Commentary ticker.
  panel(22, H - 52, 620, 34, 10, 'rgba(10,16,38,0.95)');
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(22, H - 52, 7, 34);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(G.commentary, 42, H - 30);
  // Controls hint.
  ctx.textAlign = 'right';
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('', W - 22, H - 172);
  drawMinimap();
}
export function drawMinimap() {
  const x = W - 196;
  const y = H - 156;
  const w = 174;
  const h = 92;
  panel(x - 6, y - 6, w + 12, h + 12, 10, 'rgba(10,16,38,0.78)');
  ctx.fillStyle = '#176b35';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 13, 0, 6.29); ctx.stroke();
  ctx.strokeRect(x, y + h * 0.24, 20, h * 0.52);
  ctx.strokeRect(x + w - 20, y + h * 0.24, 20, h * 0.52);
  for (const p of G.players) {
    ctx.fillStyle = p.team === 0 ? '#f5a623' : '#ff5d7a';
    ctx.beginPath();
    ctx.arc(x + (p.x + PX) / (PX * 2) * w, y + (p.y + PY) / (PY * 2) * h, p === G.controlled ? 4 : 3, 0, 6.29);
    ctx.fill();
    if (p === G.controlled) { ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + (G.ball.x + PX) / (PX * 2) * w, y + (G.ball.y + PY) / (PY * 2) * h, 3.2, 0, 6.29);
  ctx.fill();
}
export function drawBanner() {
  if (G.state !== 'banner' && G.state !== 'pause') return;
  const title = G.state === 'pause' ? 'PAUSED' : G.banner;
  const sub = G.state === 'pause' ? 'Press P to resume. M mutes the stadium.' : G.bannerSub;
  const grad = ctx.createLinearGradient(0, 250, 0, 470);
  grad.addColorStop(0, 'rgba(8,12,34,0)');
  grad.addColorStop(0.25, 'rgba(8,12,34,0.66)');
  grad.addColorStop(0.78, 'rgba(8,12,34,0.66)');
  grad.addColorStop(1, 'rgba(8,12,34,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 250, W, 220);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(245,166,35,0.65)';
  ctx.shadowBlur = 26;
  ctx.fillText(title, W / 2, 368);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText(sub, W / 2, 410);
}
export function drawMenu() {
  if (G.state !== 'menu') return;
  const grad = ctx.createLinearGradient(0, 0, 760, 0);
  grad.addColorStop(0, 'rgba(7,10,30,0.94)');
  grad.addColorStop(0.72, 'rgba(7,10,30,0.78)');
  grad.addColorStop(1, 'rgba(7,10,30,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 820, H);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('SEVEN-A-SIDE UNDER THE FLOODLIGHTS', 118, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText('LANTERN', 112, 198);
  ctx.fillStyle = '#f5a623';
  ctx.fillText('LEAGUE', 112, 272);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Lead Lantern City past Harbor Rovers', 118, 314);
  ctx.fillText('over two halves at Lantern Park.', 118, 342);
  ctx.font = '600 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#aeb8e8';
  const lines = [
    'WASD or arrows to move, Shift to sprint',
    'J or click to pass, L for a through ball',
    'Hold Space to charge a shot, K to tackle',
    'Q switches player, P pauses, M mutes',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 118, 372 + i * 21));
  DIFFS.forEach((d, i) => {
    const x = 118 + i * 168;
    panel(x, 452, 150, 54, 12, i === G.diff ? '#f5a623' : 'rgba(32,42,84,0.92)');
    ctx.textAlign = 'center';
    ctx.fillStyle = i === G.diff ? '#173042' : '#ffffff';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(d.name, x + 75, 478);
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(`press ${i + 1}`, x + 75, 497);
  });
  panel(118, 530, 274, 62, 14, '#0e7c86');
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KICK OFF', 255, 570);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#aeb8e8';
  ctx.textAlign = 'left';
  ctx.fillText('or press Enter', 412, 568);
}
export function drawFullTime() {
  if (G.state !== 'fulltime') return;
  ctx.fillStyle = 'rgba(7,10,30,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(300, 86, 680, 548, 22, 'rgba(12,18,46,0.96)');
  ctx.strokeStyle = '#f5a623';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(300, 86, 680, 548, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('FULL TIME AT LANTERN PARK', W / 2, 132);
  const winner = G.score[0] === G.score[1] ? 'Honours even under the lanterns'
    : G.score[0] > G.score[1] ? 'Lantern City take the night' : 'Harbor Rovers spoil the party';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(winner, W / 2, 182);
  ctx.font = '900 74px system-ui, sans-serif';
  ctx.fillStyle = '#f5a623';
  ctx.fillText(`${G.score[0]}`, W / 2 - 150, 268);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('-', W / 2, 268);
  ctx.fillStyle = '#ff5d7a';
  ctx.fillText(`${G.score[1]}`, W / 2 + 150, 268);
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = '#f5a623';
  ctx.fillText('LANTERN CITY', W / 2 - 150, 300);
  ctx.fillStyle = '#ff5d7a';
  ctx.fillText('HARBOR ROVERS', W / 2 + 150, 300);
  const possTotal = Math.max(1, G.stats.possession[0] + G.stats.possession[1]);
  const poss = Math.round(G.stats.possession[0] / possTotal * 100);
  const rows = [
    ['Possession', `${poss}%`, `${100 - poss}%`],
    ['Shots', G.stats.shots[0], G.stats.shots[1]],
    ['On target', G.stats.onTarget[0], G.stats.onTarget[1]],
    ['Corners', G.stats.corners[0], G.stats.corners[1]],
    ['Fouls', G.stats.fouls[0], G.stats.fouls[1]],
  ];
  ctx.font = '700 18px system-ui, sans-serif';
  rows.forEach((row, i) => {
    const y = 348 + i * 34;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(row[1]), W / 2 - 150, y);
    ctx.fillStyle = '#aeb8e8';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(row[0].toUpperCase(), W / 2, y);
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(row[2]), W / 2 + 150, y);
  });
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  const scorerText = G.scorers.length
    ? G.scorers.map((s) => `${s.name} ${s.minute}'`).join('   ·   ')
    : 'No goals. The goalkeepers owned the night.';
  ctx.fillText(scorerText, W / 2, 536);
  panel(490, 560, 300, 62, 14, '#0e7c86');
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('PLAY AGAIN', W / 2, 600);
}
