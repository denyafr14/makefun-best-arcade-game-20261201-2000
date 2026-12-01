// Screenshot staging for LUMEN SWARM. ?shot=start|play|intense|over builds
// one exact scene, freezes the simulation, and sets window.__shotReady.
// Every staged scene is a real render of the game's own code.

import { ENEMIES, VIEW } from './config.js';

function placeEnemy(world, kind, x, y, overrides = {}) {
  const def = ENEMIES[kind];
  world.enemies.push({
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: overrides.hp ?? def.hp,
    maxHp: def.hp,
    radius: def.radius,
    speed: def.speed,
    age: world.rng.range(0, 3),
    phase: world.rng.range(0, Math.PI * 2),
    state: 'approach',
    stateTimer: 1,
    dashX: 0,
    dashY: 0,
    fireTimer: 1.5,
  });
}

function placeBullet(world, x, y, angle, speed = 640) {
  world.bullets.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 4,
  });
}

export function stageShot(world, shot) {
  world.frozen = true;
  world.screen = 'playing';
  world.time = 4.2;
  const p = world.player;
  p.x = VIEW.w / 2;
  p.y = VIEW.h / 2 + 60;
  p.angle = -Math.PI / 2.5;
  p.invulnerable = 0;

  if (shot === 'start') {
    world.screen = 'title';
    world.score = 0;
    world.wave = 1;
    placeEnemy(world, 'drifter', 260, 200);
    placeEnemy(world, 'drifter', 1020, 180);
    placeEnemy(world, 'weaver', 900, 420);
    placeEnemy(world, 'darter', 380, 460);
    placeEnemy(world, 'bulwark', 640, 130);
    return;
  }

  if (shot === 'play') {
    world.wave = 2;
    world.score = 1250;
    world.kills = 14;
    world.combo = 8;
    world.multiplier = 3;
    world.comboTimer = 2.0;
    p.lives = 3;
    p.bombs = 2;
    placeEnemy(world, 'drifter', 820, 220);
    placeEnemy(world, 'drifter', 420, 300);
    placeEnemy(world, 'darter', 950, 420);
    placeEnemy(world, 'weaver', 300, 180);
    placeEnemy(world, 'weaver', 1050, 300);
    placeBullet(world, p.x + 60, p.y - 40, -Math.PI / 2.4);
    placeBullet(world, p.x + 90, p.y - 70, -Math.PI / 2.2);
    placeBullet(world, p.x + 30, p.y - 10, -Math.PI / 2.6);
    world.powerups.push({ kind: 'spread', x: 700, y: 500, vy: 0, life: 9 });
    return;
  }

  if (shot === 'intense') {
    world.wave = 6;
    world.score = 8450;
    world.kills = 87;
    world.combo = 20;
    world.multiplier = 6;
    world.comboTimer = 1.8;
    p.lives = 2;
    p.bombs = 1;
    p.shield = true;
    p.spreadUntil = world.time + 7;
    placeEnemy(world, 'drifter', 240, 180);
    placeEnemy(world, 'drifter', 1080, 220);
    placeEnemy(world, 'drifter', 560, 140);
    placeEnemy(world, 'darter', 880, 480);
    placeEnemy(world, 'darter', 340, 520);
    placeEnemy(world, 'weaver', 720, 200);
    placeEnemy(world, 'weaver', 180, 380);
    placeEnemy(world, 'bulwark', 1020, 380, { hp: 3 });
    placeEnemy(world, 'spitter', 1120, 130);
    placeEnemy(world, 'spitter', 160, 300);
    placeBullet(world, p.x + 60, p.y - 50, -Math.PI / 2.3);
    placeBullet(world, p.x + 100, p.y - 90, -Math.PI / 2.1);
    placeBullet(world, p.x - 40, p.y - 60, -Math.PI / 2.5);
    placeBullet(world, p.x + 140, p.y - 30, -Math.PI / 2.0);
    world.enemyBullets.push({ x: 900, y: 300, vx: -90, vy: 120, radius: 6 });
    world.enemyBullets.push({ x: 500, y: 240, vx: 60, vy: 140, radius: 6 });
    world.powerups.push({ kind: 'rapid', x: 760, y: 540, vy: 0, life: 9 });
    world.burst(700, 300, '#ff5da2', 10, 200);
    world.burst(980, 420, '#2ec4ff', 8, 180);
    return;
  }

  // over
  world.screen = 'gameover';
  world.score = 12480;
  world.kills = 143;
  world.wave = 7;
  world.best = 12480;
  p.lives = 0;
  placeEnemy(world, 'drifter', 300, 220);
  placeEnemy(world, 'weaver', 980, 300);
  placeEnemy(world, 'bulwark', 640, 160, { hp: 2 });
}
