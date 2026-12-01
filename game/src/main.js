// LUMEN SWARM — entry point: the loop, the screens, and the debug handle
// the headless play-test drives. No game rule lives here; world.js owns them.

import { Sfx } from './audio.js';
import { VIEW } from './config.js';
import { Input } from './input.js';
import { makeRng } from './random.js';
import { drawGameOver, drawHud, drawPaused, drawTitle, drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) >>> 0;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const sfx = new Sfx();
const input = new Input(canvas);
const rng = makeRng(seed);
const world = new World(rng, sfx);

if (shot) stageShot(world, shot);

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!world.frozen) {
    if (world.screen === 'title') {
      if (input.wasPressed('Enter') || input.mouse.down) {
        sfx.ensure();
        sfx.click();
        world.startGame();
      }
    } else if (world.screen === 'playing') {
      if (input.wasPressed('p')) {
        world.screen = 'paused';
        sfx.click();
      } else if (input.wasPressed('r')) {
        world.startGame();
      } else if (input.wasPressed('m')) {
        sfx.toggleMute();
      }
    } else if (world.screen === 'paused') {
      if (input.wasPressed('p') || input.wasPressed('Enter')) world.screen = 'playing';
      else if (input.wasPressed('r')) world.startGame();
    } else if (world.screen === 'gameover') {
      if (input.wasPressed('r') || input.wasPressed('Enter') || input.mouse.down) {
        sfx.ensure();
        world.startGame();
      }
    }
    world.update(dt, input);
  }

  drawWorld(ctx, world);
  if (world.screen === 'playing' || world.screen === 'paused') drawHud(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'paused') drawPaused(ctx);
  if (world.screen === 'gameover') drawGameOver(ctx, world);

  input.endFrame();
  if (!window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

// Headless play-tests and the screenshot stages drive the game through this.
window.__lumen = {
  world,
  input,
  start: () => world.startGame(),
  snapshot: () => ({
    screen: world.screen,
    score: world.score,
    lives: world.player.lives,
    bombs: world.player.bombs,
    wave: world.wave,
    kills: world.kills,
    combo: world.combo,
    multiplier: world.multiplier,
    enemies: world.enemies.length,
    bullets: world.bullets.length,
    powerups: world.powerups.length,
    best: world.best,
  }),
};

requestAnimationFrame(frame);
