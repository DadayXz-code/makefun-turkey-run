// world.js — the farm the turkey runs through.
// The run is 1500 metres to freedom, in three stages that grow harder:
//   0 Farmyard   (0–500 m): fences and hay bales
//   1 Cornfield  (500–1000 m): fences, bales and pumpkins, faster
//   2 Kitchen    (1000–1500 m): ovens and swinging carving knives
// Obstacles and corn are spawned ahead of the turkey from a seeded RNG,
// so the same seed always builds the same farm (used by the screenshots).
import { makeRng } from './rng.js';

export const GOAL_DISTANCE = 1500;
export const GROUND_Y = 600;

export const STAGES = [
  { name: 'FARMYARD', until: 500, speed: 340, gapMin: 300, gapMax: 520 },
  { name: 'CORNFIELD', until: 1000, speed: 430, gapMin: 260, gapMax: 460 },
  { name: 'KITCHEN', until: GOAL_DISTANCE, speed: 520, gapMin: 230, gapMax: 420 },
];

export function stageAt(distance) {
  for (let i = 0; i < STAGES.length; i++) {
    if (distance < STAGES[i].until) return i;
  }
  return STAGES.length - 1;
}

// Kinds of obstacle, with the jump/slide they demand.
export const OBSTACLE_KINDS = {
  fence: { w: 64, h: 56, jump: true },
  bale: { w: 84, h: 84, jump: true },
  pumpkin: { w: 70, h: 52, jump: true },
  oven: { w: 120, h: 150, jump: true },
  knife: { w: 26, h: 130, slide: true },
};

export class World {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.obstacles = [];
    this.corns = [];
    this.leaves = [];
    this.nextSpawnX = 900;
    this.spawnedTo = 0;
    this._seedLeaves();
  }

  _seedLeaves() {
    for (let i = 0; i < 26; i++) {
      this.leaves.push({
        x: this.rng.range(0, 1280),
        y: this.rng.range(0, 500),
        size: this.rng.range(4, 9),
        spin: this.rng.range(-2, 2),
        fall: this.rng.range(12, 34),
        hue: this.rng.pick(['#e07b2a', '#d9a441', '#c1272d', '#7da23c']),
      });
    }
  }

  // Spawn obstacles and corn until the world is built out to worldX.
  ensureBuiltTo(worldX) {
    while (this.spawnedTo < worldX) {
      const stage = stageAt(this.spawnedTo / 10);
      const cfg = STAGES[stage];
      const gap = this.rng.range(cfg.gapMin, cfg.gapMax);
      const x = this.nextSpawnX;
      this.nextSpawnX += gap;
      this.spawnedTo = x;
      const kind = this._pickKind(stage);
      this.obstacles.push({ kind, x, passed: false, swing: this.rng.range(0, Math.PI * 2) });
      // Corn: a small arc over low obstacles, a line of three on open ground.
      if (this.rng.chance(0.62)) {
        const golden = this.rng.chance(0.14);
        const baseY = kind === 'knife' ? GROUND_Y - 40 : GROUND_Y - 150;
        const n = this.rng.chance(0.5) ? 3 : 1;
        for (let i = 0; i < n; i++) {
          this.corns.push({ x: x + 40 + i * 44, y: baseY, golden: golden && i === 1, got: false });
        }
      }
    }
  }

  _pickKind(stage) {
    const roll = this.rng.next();
    // A gentle opening: the first stretch is fences only, so the player
    // learns the jump before the kitchen's knives show up.
    if (this.spawnedTo < 1600) return 'fence';
    if (stage === 0) return roll < 0.55 ? 'fence' : 'bale';
    if (stage === 1) {
      if (roll < 0.4) return 'fence';
      if (roll < 0.75) return 'bale';
      return 'pumpkin';
    }
    if (roll < 0.34) return 'oven';
    if (roll < 0.62) return 'knife';
    if (roll < 0.82) return 'bale';
    return 'fence';
  }

  // Drop obstacles and corn far behind the camera.
  prune(beforeX) {
    this.obstacles = this.obstacles.filter((o) => o.x > beforeX - 200);
    this.corns = this.corns.filter((c) => c.x > beforeX - 200 && !c.got);
  }

  // Falling autumn leaves, purely decorative.
  updateLeaves(dt, w) {
    for (const leaf of this.leaves) {
      leaf.y += leaf.fall * dt;
      leaf.x += Math.sin(leaf.y * 0.02 + leaf.spin * 4) * 22 * dt - 14 * dt;
      if (leaf.y > 640) {
        leaf.y = -12;
        leaf.x = Math.random() * w + 200;
      }
      if (leaf.x < -20) leaf.x = w + 10;
    }
  }
}
