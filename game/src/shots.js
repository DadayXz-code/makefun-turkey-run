// shots.js — deterministic screenshot states for Gobble Run.
// The game reads ?shot=<name>&seed=<n> from the URL. Each shot composes
// one fixed, readable moment of the game with a seeded world, then freezes
// time so every screenshot of the same shot is identical:
//   start   — the title screen over the farmyard
//   play    — mid-run in the cornfield, jumping a hay bale, farmer close
//   kitchen — mid-run in the kitchen stage, oven glowing, knife swinging
//   caught  — the end screen after being caught
//   escaped — the end screen after escaping
// Real play never uses these; they exist only so the entry's screenshots
// are honest renders of the game's own code.
import { World, GROUND_Y, STAGES } from './world.js';

function buildWorldAt(game, distance, seed) {
  game.reset(seed);
  game.distance = distance;
  game.scrollX = distance * 10;
  game.world = new World(seed);
  game.world.ensureBuiltTo(game.scrollX + 1280 + 500);
  game.stage = distance < 500 ? 0 : distance < 1000 ? 1 : 2;
  game.speed = STAGES[game.stage].speed;
}

export function applyShot(game, name, seed) {
  const s = seed === undefined ? 7 : seed;
  game.shotMode = true;
  if (name === 'start') {
    game.reset(s);
    game.state = 'title';
    game.time = 2.0;
    game.world.ensureBuiltTo(1800);
  } else if (name === 'play') {
    buildWorldAt(game, 640, s);
    game.state = 'playing';
    game.time = 6.5;
    game.score = 1240;
    game.cornEaten = 9;
    game.hearts = 3;
    game.farmerGap = 150;
    game.runPhase = 1.2;
    game.turkeyY = GROUND_Y - 120;
    game.vy = -220;
    game.onGround = false;
    game.stageBanner = 'CORNFIELD';
    game.bannerTimer = 0; // banner already shown
  } else if (name === 'kitchen') {
    buildWorldAt(game, 1180, s + 3);
    game.state = 'playing';
    game.time = 9.4;
    game.score = 2310;
    game.cornEaten = 17;
    game.hearts = 2;
    game.farmerGap = 95;
    game.runPhase = 2.6;
    game.sliding = true;
    game.slideTimer = 0.4;
    game.stageBanner = 'KITCHEN';
    game.bannerTimer = 1.6;
  } else if (name === 'caught') {
    buildWorldAt(game, 812, s + 11);
    game.state = 'caught';
    game.time = 11.0;
    game.score = 1875;
    game.cornEaten = 12;
    game.stumbles = 3;
    game.hearts = 0;
    game.farmerGap = 0;
    game.endReason = 'the farmer grabbed your tail feathers';
    game.best = 1875;
  } else if (name === 'escaped') {
    buildWorldAt(game, 1500, s + 5);
    game.state = 'escaped';
    game.time = 14.0;
    game.score = 4860;
    game.cornEaten = 23;
    game.stumbles = 1;
    game.hearts = 2;
    game.farmerGap = 380;
    game.best = 4860;
  } else {
    game.reset(s);
    game.state = 'title';
  }
  // Shots are frozen frames: never let a hurt-blink or spotted flash
  // depend on wall-clock time, or two screenshots of one shot would differ.
  game.hurtTimer = 0;
  game.spottedFlash = 0;
  game.render();
}
