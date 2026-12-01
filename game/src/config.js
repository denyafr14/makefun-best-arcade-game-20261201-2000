// LUMEN SWARM — tuning and enemy definitions.
// One file holds every number the game balances on, so a tweak never
// means hunting through the update loop.

export const VIEW = { w: 1280, h: 720 };

export const PLAYER = {
  radius: 14,
  speed: 330,
  fireInterval: 0.14,
  bulletSpeed: 640,
  bulletRadius: 4,
  lives: 3,
  invulnerableSeconds: 2.0,
  bombsStart: 2,
  bombsMax: 3,
};

export const COMBO = {
  windowSeconds: 2.5,
  maxMultiplier: 8,
  riskDistance: 140,
  riskBonus: 25,
};

// Enemy kinds. hp: hits to kill. speed: px/s at wave 1. score: base points.
// behavior: chase (steer at the player), lunge (telegraph then dash),
// weave (sine drift toward the player), tank (slow, splits on death),
// spitter (keeps its distance, fires orbs).
export const ENEMIES = {
  drifter: { hp: 1, speed: 70, radius: 16, score: 50, color: '#ff5da2', behavior: 'chase' },
  darter: { hp: 1, speed: 150, radius: 12, score: 75, color: '#ff9f1c', behavior: 'lunge' },
  weaver: { hp: 2, speed: 110, radius: 14, score: 100, color: '#2ec4ff', behavior: 'weave' },
  bulwark: { hp: 4, speed: 45, radius: 30, score: 200, color: '#b388ff', behavior: 'tank' },
  spitter: { hp: 2, speed: 90, radius: 15, score: 150, color: '#7dff5e', behavior: 'spitter' },
};

// Which kinds may appear, by wave. Earlier waves teach one kind at a time.
export const WAVE_UNLOCKS = [
  ['drifter'],
  ['drifter', 'darter'],
  ['drifter', 'darter', 'weaver'],
  ['drifter', 'darter', 'weaver', 'spitter'],
  ['drifter', 'darter', 'weaver', 'spitter', 'bulwark'],
];

export function waveSize(wave) {
  return 6 + wave * 3;
}

export function waveSpeedScale(wave) {
  return 1 + (wave - 1) * 0.045;
}

export function spawnInterval(wave) {
  return Math.max(0.35, 1.1 - wave * 0.07);
}

export const POWERUPS = {
  spread: { seconds: 12, color: '#ffd60a', label: 'SPREAD' },
  rapid: { seconds: 8, color: '#2ec4ff', label: 'RAPID' },
  shield: { seconds: 0, color: '#7dff5e', label: 'SHIELD' },
  bomb: { seconds: 0, color: '#ff5da2', label: '+BOMB' },
  star: { seconds: 0, color: '#ffffff', label: '+500' },
};

export const DROP_CHANCE = 0.12;
export const BOMB_RADIUS = 260;
export const BOMB_DAMAGE = 3;
