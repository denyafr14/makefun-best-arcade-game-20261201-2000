// LUMEN SWARM — the world: player, enemies, bullets, waves, score, lives.
// No drawing here (render.js does that); this file owns every rule.

import {
  BOMB_DAMAGE,
  BOMB_RADIUS,
  COMBO,
  DROP_CHANCE,
  ENEMIES,
  PLAYER,
  POWERUPS,
  VIEW,
  WAVE_UNLOCKS,
  spawnInterval,
  waveSize,
  waveSpeedScale,
} from './config.js';

const TAU = Math.PI * 2;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export class World {
  constructor(rng, sfx) {
    this.rng = rng;
    this.sfx = sfx;
    this.reset();
  }

  reset() {
    this.screen = 'title';
    this.frozen = false;
    this.player = {
      x: VIEW.w / 2,
      y: VIEW.h / 2,
      angle: -Math.PI / 2,
      radius: PLAYER.radius,
      lives: PLAYER.lives,
      bombs: PLAYER.bombsStart,
      invulnerable: 0,
      fireCooldown: 0,
      spreadUntil: 0,
      rapidUntil: 0,
      shield: false,
    };
    this.enemies = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.particles = [];
    this.popups = [];
    this.powerups = [];
    this.shockwaves = [];
    this.score = 0;
    this.kills = 0;
    this.combo = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
    this.wave = 0;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.waveBanner = 0;
    this.waveClearBonus = 0;
    this.shake = 0;
    this.hitStop = 0;
    this.time = 0;
    this.best = 0;
    this.deaths = 0;
  }

  startGame() {
    this.reset();
    this.screen = 'playing';
    this.beginWave(1);
  }

  beginWave(n) {
    this.wave = n;
    const size = waveSize(n);
    const kinds = WAVE_UNLOCKS[Math.min(n - 1, WAVE_UNLOCKS.length - 1)];
    const queue = [];
    for (let i = 0; i < size; i++) {
      // Early waves lean on the first kinds; later waves mix everything.
      const pool = kinds.slice(0, Math.min(kinds.length, 1 + Math.floor(i / 4) + 1));
      queue.push(this.rng.pick(pool));
    }
    this.spawnQueue = queue;
    this.spawnTimer = 0.6;
    this.waveBanner = 2.2;
    this.sfx.waveStart();
  }

  spawnEnemy(kind) {
    const def = ENEMIES[kind];
    const speed = def.speed * waveSpeedScale(this.wave) * this.rng.range(0.9, 1.1);
    // Spawn on a random edge, at least 180px from the player.
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries++) {
      const edge = this.rng.int(0, 3);
      if (edge === 0) { x = this.rng.range(40, VIEW.w - 40); y = 30; }
      else if (edge === 1) { x = this.rng.range(40, VIEW.w - 40); y = VIEW.h - 30; }
      else if (edge === 2) { x = 30; y = this.rng.range(40, VIEW.h - 40); }
      else { x = VIEW.w - 30; y = this.rng.range(40, VIEW.h - 40); }
      if (dist2(x, y, this.player.x, this.player.y) > 180 * 180) break;
    }
    this.enemies.push({
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: def.hp,
      maxHp: def.hp,
      radius: def.radius,
      speed,
      age: 0,
      phase: this.rng.range(0, TAU),
      state: 'approach',
      stateTimer: this.rng.range(0.8, 1.4),
      dashX: 0,
      dashY: 0,
      fireTimer: this.rng.range(1.2, 2.2),
    });
  }

  fireBullet(angle, speedMul = 1) {
    const p = this.player;
    this.bullets.push({
      x: p.x + Math.cos(angle) * (p.radius + 6),
      y: p.y + Math.sin(angle) * (p.radius + 6),
      vx: Math.cos(angle) * PLAYER.bulletSpeed * speedMul,
      vy: Math.sin(angle) * PLAYER.bulletSpeed * speedMul,
      radius: PLAYER.bulletRadius,
    });
  }

  detonateBomb() {
    const p = this.player;
    if (p.bombs <= 0 || this.screen !== 'playing') return;
    p.bombs -= 1;
    this.sfx.bomb();
    this.shake = Math.max(this.shake, 14);
    this.shockwaves.push({ x: p.x, y: p.y, r: 20, maxR: BOMB_RADIUS, life: 0.5, maxLife: 0.5 });
    for (const e of this.enemies) {
      if (dist2(e.x, e.y, p.x, p.y) <= BOMB_RADIUS * BOMB_RADIUS) e.hp -= BOMB_DAMAGE;
    }
    this.enemyBullets = this.enemyBullets.filter(
      (b) => dist2(b.x, b.y, p.x, p.y) > BOMB_RADIUS * BOMB_RADIUS,
    );
    this.collectDeadEnemies();
  }

  addScore(base, x, y, risky) {
    const gained = base * this.multiplier + (risky ? COMBO.riskBonus : 0);
    this.score += gained;
    this.popups.push({
      x,
      y,
      text: `+${gained}`,
      life: 0.9,
      maxLife: 0.9,
      color: risky ? '#ffd60a' : '#ffffff',
    });
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, TAU);
      const v = this.rng.range(speed * 0.3, speed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: this.rng.range(0.3, 0.7),
        maxLife: 0.7,
        color,
        size: this.rng.range(2, 5),
      });
    }
  }

  killEnemy(e, index) {
    const def = ENEMIES[e.kind];
    const risky = dist2(e.x, e.y, this.player.x, this.player.y) <= COMBO.riskDistance ** 2;
    this.kills += 1;
    this.combo += 1;
    this.comboTimer = COMBO.windowSeconds;
    this.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(this.combo / 4));
    this.addScore(def.score, e.x, e.y, risky);
    this.burst(e.x, e.y, def.color, e.kind === 'bulwark' ? 26 : 14, 260);
    this.sfx.enemyPop();
    this.enemies.splice(index, 1);
    if (e.kind === 'bulwark') {
      for (let i = 0; i < 2; i++) {
        const angle = this.rng.range(0, TAU);
        this.enemies.push({
          kind: 'drifter',
          x: e.x + Math.cos(angle) * 24,
          y: e.y + Math.sin(angle) * 24,
          vx: 0,
          vy: 0,
          hp: 1,
          maxHp: 1,
          radius: ENEMIES.drifter.radius,
          speed: ENEMIES.drifter.speed * waveSpeedScale(this.wave),
          age: 0,
          phase: this.rng.range(0, TAU),
          state: 'approach',
          stateTimer: 0.5,
          dashX: 0,
          dashY: 0,
          fireTimer: 0,
        });
      }
    }
    if (this.rng.chance(DROP_CHANCE)) this.dropPowerup(e.x, e.y);
  }

  collectDeadEnemies() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (this.enemies[i].hp <= 0) this.killEnemy(this.enemies[i], i);
    }
  }

  dropPowerup(x, y) {
    const kinds = Object.keys(POWERUPS);
    const kind = this.rng.pick(kinds);
    this.powerups.push({ kind, x, y, vy: 26, life: 9 });
  }

  applyPowerup(kind) {
    const p = this.player;
    if (kind === 'spread') p.spreadUntil = this.time + POWERUPS.spread.seconds;
    else if (kind === 'rapid') p.rapidUntil = this.time + POWERUPS.rapid.seconds;
    else if (kind === 'shield') p.shield = true;
    else if (kind === 'bomb') p.bombs = Math.min(PLAYER.bombsMax, p.bombs + 1);
    else if (kind === 'star') this.score += 500;
    this.popups.push({
      x: p.x,
      y: p.y - 30,
      text: POWERUPS[kind].label,
      life: 1,
      maxLife: 1,
      color: POWERUPS[kind].color,
    });
    this.sfx.powerUp();
  }

  hitPlayer() {
    const p = this.player;
    if (p.invulnerable > 0 || this.screen !== 'playing') return;
    if (p.shield) {
      p.shield = false;
      p.invulnerable = 1.2;
      this.burst(p.x, p.y, '#7dff5e', 18, 220);
      this.popups.push({ x: p.x, y: p.y - 30, text: 'SHIELD!', life: 1, maxLife: 1, color: '#7dff5e' });
      return;
    }
    p.lives -= 1;
    this.deaths += 1;
    this.combo = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
    this.enemyBullets = [];
    this.shake = 16;
    this.hitStop = 0.12;
    this.burst(p.x, p.y, '#ffffff', 30, 320);
    this.sfx.playerHit();
    if (p.lives <= 0) {
      this.screen = 'gameover';
      this.best = Math.max(this.best, this.score);
      this.sfx.gameOver();
    } else {
      p.invulnerable = PLAYER.invulnerableSeconds;
    }
  }

  update(dt, input) {
    this.time += dt;
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.waveBanner > 0) this.waveBanner -= dt;

    // Particles, popups and shockwaves age in every screen.
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 1 - 2.2 * dt;
      pt.vy *= 1 - 2.2 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pp = this.popups[i];
      pp.y -= 34 * dt;
      pp.life -= dt;
      if (pp.life <= 0) this.popups.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.r += (s.maxR - s.r) * dt * 6;
      s.life -= dt;
      if (s.life <= 0) this.shockwaves.splice(i, 1);
    }

    if (this.screen !== 'playing') return;
    const p = this.player;

    // Combo decay.
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }
    if (p.invulnerable > 0) p.invulnerable -= dt;

    // Player movement and aim.
    const mv = input.moveVector();
    p.x = Math.min(VIEW.w - p.radius, Math.max(p.radius, p.x + mv.x * PLAYER.speed * dt));
    p.y = Math.min(VIEW.h - p.radius, Math.max(p.radius, p.y + mv.y * PLAYER.speed * dt));
    p.angle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);

    // Firing.
    p.fireCooldown -= dt;
    if (input.firing() && p.fireCooldown <= 0) {
      const rapid = this.time < p.rapidUntil;
      if (this.time < p.spreadUntil) {
        this.fireBullet(p.angle - 0.14);
        this.fireBullet(p.angle);
        this.fireBullet(p.angle + 0.14);
      } else {
        this.fireBullet(p.angle);
      }
      p.fireCooldown = PLAYER.fireInterval * (rapid ? 0.55 : 1);
      this.sfx.shoot();
    }
    if (input.wasPressed('bomb') || input.wasPressed('x')) this.detonateBomb();

    // Spawning.
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnEnemy(this.spawnQueue.shift());
        this.spawnTimer = spawnInterval(this.wave) * this.rng.range(0.7, 1.3);
      }
    } else if (this.enemies.length === 0) {
      this.waveClearBonus = 100 * this.wave;
      this.score += this.waveClearBonus;
      this.popups.push({
        x: VIEW.w / 2,
        y: VIEW.h / 2 - 40,
        text: `WAVE ${this.wave} CLEAR  +${this.waveClearBonus}`,
        life: 1.6,
        maxLife: 1.6,
        color: '#ffd60a',
      });
      this.beginWave(this.wave + 1);
    }

    // Enemies.
    for (const e of this.enemies) {
      e.age += dt;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d;
      const ny = dy / d;
      if (e.kind === 'darter') {
        e.stateTimer -= dt;
        if (e.state === 'approach') {
          e.x += nx * e.speed * 0.7 * dt;
          e.y += ny * e.speed * 0.7 * dt;
          if (e.stateTimer <= 0) {
            e.state = 'telegraph';
            e.stateTimer = 0.4;
          }
        } else if (e.state === 'telegraph') {
          if (e.stateTimer <= 0) {
            e.state = 'dash';
            e.stateTimer = 0.45;
            e.dashX = nx;
            e.dashY = ny;
          }
        } else {
          e.x += e.dashX * e.speed * 3.2 * dt;
          e.y += e.dashY * e.speed * 3.2 * dt;
          if (e.stateTimer <= 0) {
            e.state = 'approach';
            e.stateTimer = this.rng.range(0.9, 1.5);
          }
        }
      } else if (e.kind === 'weaver') {
        const wobble = Math.sin(e.age * 3.2 + e.phase) * 90;
        e.x += (nx * e.speed + -ny * wobble) * dt;
        e.y += (ny * e.speed + nx * wobble) * dt;
      } else if (e.kind === 'spitter') {
        if (d < 240) {
          e.x -= nx * e.speed * dt;
          e.y -= ny * e.speed * dt;
        } else if (d > 320) {
          e.x += nx * e.speed * dt;
          e.y += ny * e.speed * dt;
        }
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && d < 560) {
          e.fireTimer = this.rng.range(1.8, 2.6);
          this.enemyBullets.push({
            x: e.x,
            y: e.y,
            vx: nx * 170,
            vy: ny * 170,
            radius: 6,
          });
        }
      } else {
        e.x += nx * e.speed * dt;
        e.y += ny * e.speed * dt;
      }
      e.x = Math.min(VIEW.w - e.radius, Math.max(e.radius, e.x));
      e.y = Math.min(VIEW.h - e.radius, Math.max(e.radius, e.y));
    }

    // Player bullets.
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -20 || b.x > VIEW.w + 20 || b.y < -20 || b.y > VIEW.h + 20) {
        this.bullets.splice(i, 1);
        continue;
      }
      let hit = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (dist2(b.x, b.y, e.x, e.y) <= (b.radius + e.radius) ** 2) {
          e.hp -= 1;
          this.burst(b.x, b.y, ENEMIES[e.kind].color, 4, 140);
          hit = true;
          break;
        }
      }
      if (hit) this.bullets.splice(i, 1);
    }
    this.collectDeadEnemies();

    // Enemy bullets.
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -20 || b.x > VIEW.w + 20 || b.y < -20 || b.y > VIEW.h + 20) {
        this.enemyBullets.splice(i, 1);
        continue;
      }
      if (dist2(b.x, b.y, p.x, p.y) <= (b.radius + p.radius - 4) ** 2) {
        this.enemyBullets.splice(i, 1);
        this.hitPlayer();
      }
    }

    // Enemies touching the player.
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (dist2(e.x, e.y, p.x, p.y) <= (e.radius + p.radius - 2) ** 2) {
        if (p.shield) {
          this.killEnemy(e, i);
          this.hitPlayer();
        } else {
          this.killEnemy(e, i);
          this.hitPlayer();
        }
        if (this.screen !== 'playing') break;
      }
    }

    // Power-ups drift, magnetize, and get collected.
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const pu = this.powerups[i];
      pu.life -= dt;
      if (pu.life <= 0) {
        this.powerups.splice(i, 1);
        continue;
      }
      const d = Math.hypot(p.x - pu.x, p.y - pu.y);
      if (d < 110) {
        pu.x += ((p.x - pu.x) / (d || 1)) * 260 * dt;
        pu.y += ((p.y - pu.y) / (d || 1)) * 260 * dt;
      } else {
        pu.y += pu.vy * dt;
      }
      if (d < p.radius + 18) {
        this.applyPowerup(pu.kind);
        this.powerups.splice(i, 1);
      }
    }
  }
}
