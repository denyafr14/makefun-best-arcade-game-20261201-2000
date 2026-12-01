// LUMEN SWARM — all canvas drawing: the arena, the ships, the HUD and
// the screens. The world only holds state; this file makes it readable.

import { ENEMIES, POWERUPS, VIEW } from './config.js';
import { mulberry32 } from './random.js';

const TAU = Math.PI * 2;
const FONT = '"Courier New", ui-monospace, monospace';

// A fixed starfield, drawn every frame from the same numbers.
const STARS = (() => {
  const next = mulberry32(20261201);
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: next() * VIEW.w,
      y: next() * VIEW.h,
      r: 0.6 + next() * 1.7,
      twinkle: next() * TAU,
      speed: 0.4 + next() * 1.2,
    });
  }
  return stars;
})();

function hexWithAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawPolygon(ctx, x, y, radius, sides, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * TAU;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawBackground(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#070714');
  grad.addColorStop(0.55, '#0b0b24');
  grad.addColorStop(1, '#12082a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Faint arena grid.
  ctx.strokeStyle = 'rgba(90,110,255,0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW.h);
  }
  for (let y = 0; y <= VIEW.h; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.w, y);
  }
  ctx.stroke();

  // Twinkling stars.
  for (const s of STARS) {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(time * s.speed + s.twinkle));
    ctx.fillStyle = `rgba(220,230,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
  }

  // Two soft nebulas, for depth.
  const nebula = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  nebula(240, 150, 260, 'rgba(46,196,255,0.10)');
  nebula(1060, 560, 300, 'rgba(255,93,162,0.09)');
}

function drawShip(ctx, x, y, angle, color, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e, time) {
  const def = ENEMIES[e.kind];
  const flashing = e.kind === 'darter' && e.state === 'telegraph' && Math.floor(time * 14) % 2 === 0;
  const color = flashing ? '#ffffff' : def.color;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = def.color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  if (e.kind === 'drifter') {
    drawPolygon(ctx, 0, 0, e.radius, 3, time * 0.8 + e.phase);
    ctx.fill();
  } else if (e.kind === 'darter') {
    const aim = Math.atan2(e.dashY || 0, e.dashX || 1);
    ctx.rotate(e.state === 'dash' ? aim : time * 1.4 + e.phase);
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -8);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 8);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'weaver') {
    ctx.rotate(time * 1.6 + e.phase);
    drawPolygon(ctx, 0, 0, e.radius, 4, 0);
    ctx.fill();
    ctx.fillStyle = '#0b0b24';
    drawPolygon(ctx, 0, 0, e.radius * 0.45, 4, 0);
    ctx.fill();
  } else if (e.kind === 'bulwark') {
    ctx.rotate(time * 0.4 + e.phase);
    drawPolygon(ctx, 0, 0, e.radius, 6, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    drawPolygon(ctx, 0, 0, e.radius * 0.55, 6, 0);
    ctx.stroke();
  } else {
    // spitter
    ctx.rotate(Math.sin(time * 2 + e.phase) * 0.2);
    ctx.fillRect(-e.radius, -e.radius, e.radius * 2, e.radius * 2);
    ctx.fillStyle = '#0b0b24';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // A small health bar for tough enemies.
  if (e.maxHp > 1) {
    const barW = 30;
    const barX = e.x - barW / 2;
    const barY = e.y - e.radius - 12;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(barX, barY, barW, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(barX, barY, barW * (e.hp / e.maxHp), 4);
  }
}

export function drawWorld(ctx, world) {
  const time = world.time;
  ctx.save();
  if (world.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, time);

  // Shockwaves under everything.
  for (const s of world.shockwaves) {
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.strokeStyle = `rgba(255,255,255,${(alpha * 0.9).toFixed(3)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.stroke();
  }

  // Power-ups.
  for (const pu of world.powerups) {
    const def = POWERUPS[pu.kind];
    const bob = Math.sin(time * 4 + pu.x) * 3;
    ctx.save();
    ctx.translate(pu.x, pu.y + bob);
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(10,10,30,0.9)';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = def.color;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pu.kind === 'spread' ? 'S' : pu.kind === 'rapid' ? 'R' : pu.kind === 'shield' ? 'H' : pu.kind === 'bomb' ? 'B' : '★', 0, 1);
    ctx.restore();
  }

  // Enemies.
  for (const e of world.enemies) drawEnemy(ctx, e, time);

  // Enemy bullets.
  for (const b of world.enemyBullets) {
    ctx.save();
    ctx.shadowColor = '#7dff5e';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#a8ff7a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Player bullets.
  for (const b of world.bullets) {
    ctx.save();
    ctx.shadowColor = '#ffe66d';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Player ship (blink while invulnerable).
  const p = world.player;
  const blink = p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  if (world.screen !== 'gameover' && !blink) {
    drawShip(ctx, p.x, p.y, p.angle, '#ffe66d');
    if (p.shield) {
      ctx.strokeStyle = 'rgba(125,255,94,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 9 + Math.sin(time * 5) * 2, 0, TAU);
      ctx.stroke();
    }
    // Aim tick: a short line toward the cursor.
    ctx.strokeStyle = 'rgba(255,230,109,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.angle) * 22, p.y + Math.sin(p.angle) * 22);
    ctx.lineTo(p.x + Math.cos(p.angle) * 34, p.y + Math.sin(p.angle) * 34);
    ctx.stroke();
  }

  // Particles.
  for (const pt of world.particles) {
    ctx.fillStyle = hexWithAlpha(pt.color, Math.max(0, pt.life / pt.maxLife));
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }

  // Floating score popups.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pp of world.popups) {
    const alpha = Math.max(0, pp.life / pp.maxLife);
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillStyle = hexWithAlpha(pp.color, alpha);
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.restore();
}

function drawLivesIcons(ctx, x, y, lives) {
  for (let i = 0; i < 3; i++) {
    const cx = x + i * 26;
    ctx.save();
    ctx.translate(cx, y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = i < lives ? '#ffe66d' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawHud(ctx, world) {
  const p = world.player;
  ctx.textBaseline = 'middle';

  // Score, top center.
  ctx.textAlign = 'center';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(255,230,109,0.8)';
  ctx.shadowBlur = 12;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.w / 2, 32);
  ctx.shadowBlur = 0;

  // Combo multiplier under the score.
  if (world.multiplier > 1) {
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillStyle = '#ffd60a';
    ctx.fillText(`COMBO x${world.multiplier}`, VIEW.w / 2, 62);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(VIEW.w / 2 - 60, 74, 120, 4);
    ctx.fillStyle = '#ffd60a';
    ctx.fillRect(VIEW.w / 2 - 60, 74, 120 * Math.max(0, world.comboTimer / 2.5), 4);
  }

  // Wave, top left.
  ctx.textAlign = 'left';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = '#2ec4ff';
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, 24, 30);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(`KILLS ${world.kills}`, 24, 56);

  // Lives, top right.
  ctx.textAlign = 'right';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('LIVES', VIEW.w - 24, 20);
  drawLivesIcons(ctx, VIEW.w - 24 - 52, 40, p.lives);

  // Bombs, bottom left.
  ctx.textAlign = 'left';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = '#ff5da2';
  ctx.fillText(`BOMBS ${p.bombs}  [X]`, 24, VIEW.h - 24);

  // Active power-ups, bottom right.
  const active = [];
  if (world.time < p.spreadUntil) active.push(`SPREAD ${Math.ceil(p.spreadUntil - world.time)}s`);
  if (world.time < p.rapidUntil) active.push(`RAPID ${Math.ceil(p.rapidUntil - world.time)}s`);
  if (p.shield) active.push('SHIELD');
  if (active.length > 0) {
    ctx.textAlign = 'right';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = '#7dff5e';
    ctx.fillText(active.join('   '), VIEW.w - 24, VIEW.h - 24);
  }

  // Wave banner.
  if (world.waveBanner > 0 && world.screen === 'playing') {
    const alpha = Math.min(1, world.waveBanner / 0.5);
    ctx.textAlign = 'center';
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillStyle = `rgba(46,196,255,${alpha.toFixed(3)})`;
    ctx.shadowColor = 'rgba(46,196,255,0.9)';
    ctx.shadowBlur = 18;
    ctx.fillText(`WAVE ${world.wave}`, VIEW.w / 2, VIEW.h / 2 - 60);
    ctx.shadowBlur = 0;
  }
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(4,4,16,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

export function drawTitle(ctx, world) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe66d';
  ctx.font = `bold 72px ${FONT}`;
  ctx.shadowColor = 'rgba(255,230,109,0.9)';
  ctx.shadowBlur = 26;
  ctx.fillText('LUMEN SWARM', VIEW.w / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2ec4ff';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('BLAST THE SWARM  •  CHAIN THE COMBO  •  SURVIVE THE WAVES', VIEW.w / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK / SPACE — fire', VIEW.w / 2, 330);
  ctx.fillText('X / RIGHT-CLICK — bomb      P — pause      M — mute', VIEW.w / 2, 362);
  ctx.fillStyle = '#ffd60a';
  ctx.font = `bold 24px ${FONT}`;
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) ctx.fillText('CLICK OR PRESS ENTER TO START', VIEW.w / 2, 450);
  if (world.best > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = `18px ${FONT}`;
    ctx.fillText(`BEST ${world.best}`, VIEW.w / 2, 500);
  }
}

export function drawPaused(ctx) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 54px ${FONT}`;
  ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2 - 20);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('P — resume      R — restart', VIEW.w / 2, VIEW.h / 2 + 30);
}

export function drawGameOver(ctx, world) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff5da2';
  ctx.font = `bold 64px ${FONT}`;
  ctx.shadowColor = 'rgba(255,93,162,0.9)';
  ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', VIEW.w / 2, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`FINAL SCORE  ${world.score}`, VIEW.w / 2, 290);
  ctx.font = `22px ${FONT}`;
  ctx.fillStyle = '#2ec4ff';
  ctx.fillText(`WAVE ${world.wave}   •   KILLS ${world.kills}   •   BEST ${world.best}`, VIEW.w / 2, 340);
  ctx.fillStyle = '#ffd60a';
  ctx.font = `bold 22px ${FONT}`;
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', VIEW.w / 2, 420);
}
