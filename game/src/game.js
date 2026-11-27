// game.js — the heart of Gobble Run: states, physics, collisions and the
// farmer's chase. The turkey runs from left to right through three stages
// (Farmyard, Cornfield, Kitchen) toward 1500 m and freedom. The farmer
// trails behind: every stumble lets him close in, every clean stretch
// pushes him back. Lose all 3 hearts — or let him touch you — and dinner
// is served. Reach 1500 m and the turkey escapes.
import { World, GOAL_DISTANCE, GROUND_Y, STAGES, stageAt, OBSTACLE_KINDS } from './world.js';
import {
  drawTurkey,
  drawFarmer,
  drawFence,
  drawHayBale,
  drawPumpkin,
  drawOven,
  drawKnife,
  drawCorn,
  drawCornStalk,
  drawScenery,
  drawButton,
  drawBigText,
  roundRect,
} from './art.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const TURKEY_X = 250;
const GRAVITY = 2600;
const JUMP_V = -980;
const MAX_HEARTS = 3;

function loadBest() {
  try {
    return Number(window.localStorage.getItem('gobble-run-best') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem('gobble-run-best', String(score));
  } catch {
    // Storage may be unavailable (private mode, hosted sandbox): ignore.
  }
}

export class Game {
  constructor(canvas, input, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = sound;
    this.state = 'title'; // title | playing | paused | caught | escaped
    this.time = 0;
    this.best = loadBest();
    this.shotMode = false;
    this.reset(7);
  }

  reset(seed) {
    this.seed = seed === undefined ? Math.floor(Math.random() * 1e9) : seed;
    this.world = new World(this.seed);
    this.distance = 0; // metres
    this.scrollX = 0; // pixels of world scrolled
    this.score = 0;
    this.hearts = MAX_HEARTS;
    this.cornEaten = 0;
    this.stumbles = 0;
    this.runPhase = 0;
    this.turkeyY = GROUND_Y;
    this.vy = 0;
    this.onGround = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.hurtTimer = 0;
    this.farmerGap = 260; // pixels between farmer and turkey
    this.farmerPhase = 0;
    this.farmerPause = 0;
    this.speed = STAGES[0].speed;
    this.stage = 0;
    this.stageBanner = '';
    this.bannerTimer = 0;
    this.spottedFlash = 0;
    this.endReason = '';
    this.announce('Gobble Run. Press Enter or tap Start to run from the farmer.');
  }

  announce(text) {
    const el = document.getElementById('status');
    if (el) el.textContent = text;
  }

  start() {
    this.reset();
    this.state = 'playing';
    this.sound.unlock();
    this.sound.startMusic();
    this.sound.gobble();
    this.stageBanner = STAGES[0].name;
    this.bannerTimer = 2.2;
    this.announce('Running! Jump with Space, slide with Down. Outrun the farmer to 1500 metres.');
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.sound.stopMusic();
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.sound.startMusic();
    }
  }

  // One stumble: lose a heart, the farmer lunges closer, brief mercy time.
  stumble(kind) {
    if (this.hurtTimer > 0 || this.state !== 'playing') return;
    this.hearts -= 1;
    this.stumbles += 1;
    this.hurtTimer = 1.4;
    this.farmerGap = Math.max(40, this.farmerGap - 150);
    this.spottedFlash = 0.5;
    this.sound.stumble();
    this.sound.farmerYell();
    this.announce(`Ouch! The ${kind} tripped you. ${this.hearts} hearts left. The farmer is closer!`);
    if (this.hearts <= 0) this.getCaught('tripped one too many times');
  }

  getCaught(reason) {
    this.state = 'caught';
    this.endReason = reason;
    this.sound.stopMusic();
    this.sound.caught();
    if (this.score > this.best) {
      this.best = this.score;
      saveBest(this.score);
    }
    this.announce(`Caught! The farmer got you after ${Math.floor(this.distance)} metres. Press R to run again.`);
  }

  escape() {
    this.state = 'escaped';
    this.sound.stopMusic();
    this.sound.escaped();
    this.sound.gobble();
    const bonus = 500 + this.hearts * 250;
    this.score += bonus;
    if (this.score > this.best) {
      this.best = this.score;
      saveBest(this.score);
    }
    this.announce(`Escaped! The turkey reached the forest after ${GOAL_DISTANCE} metres. Score ${this.score}.`);
  }

  jump() {
    if (this.state !== 'playing' || this.sliding) return;
    if (this.onGround) {
      this.vy = JUMP_V;
      this.onGround = false;
      this.sound.jump();
    }
  }

  slide() {
    if (this.state !== 'playing' || !this.onGround) return;
    this.sliding = true;
    this.slideTimer = 0.55;
  }

  update(dt) {
    this.time += dt;
    const stage = stageAt(this.distance);
    if (stage !== this.stage) {
      this.stage = stage;
      this.stageBanner = STAGES[stage].name;
      this.bannerTimer = 2.4;
      this.sound.gobble();
      this.announce(`Now entering the ${STAGES[stage].name}. It gets faster here!`);
    }
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.spottedFlash > 0) this.spottedFlash -= dt;
    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    this.world.updateLeaves(dt, VIEW_W);

    if (this.state !== 'playing') return;

    // Speed grows with stage and with distance inside the stage.
    const cfg = STAGES[this.stage];
    this.speed = cfg.speed + Math.min(90, this.distance * 0.06);
    const step = this.speed * dt;
    this.scrollX += step;
    this.distance += step / 10;
    this.score += step / 10;
    this.runPhase += dt * (this.speed / 34);
    this.farmerPhase += dt * (this.speed / 30);

    // The farmer: he jogs behind, pauses to sniff the air, then sprints.
    // He closes in slowly (9 px/s) so a careful player can outrun him for
    // the whole 1500 m; corn and clean dodges push him back.
    if (this.farmerPause > 0) {
      this.farmerPause -= dt;
    } else {
      this.farmerGap -= 9 * dt; // he never quite gives up
      if (this.farmerGap < 120 && Math.random() < dt * 0.25) {
        this.farmerPause = 1.1; // he stops to look around — your chance!
        this.announce('The farmer stopped to look around. Run!');
      }
    }
    if (this.farmerPause > 0) this.farmerGap += 130 * dt; // you pull away
    this.farmerGap = Math.min(420, Math.max(0, this.farmerGap));
    if (this.farmerGap <= 0) {
      this.getCaught('the farmer grabbed your tail feathers');
      return;
    }

    // Jump / slide physics.
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.turkeyY += this.vy * dt;
      if (this.turkeyY >= GROUND_Y) {
        this.turkeyY = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.sound.land();
      }
    }
    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }

    // Build the world ahead and drop what is behind.
    this.world.ensureBuiltTo(this.scrollX + VIEW_W + 500);
    this.world.prune(this.scrollX);

    // Collisions with obstacles.
    const tb = this._turkeyBox();
    for (const ob of this.world.obstacles) {
      if (ob.passed) continue;
      const kind = OBSTACLE_KINDS[ob.kind];
      const obX = ob.x - this.scrollX;
      if (obX < -160 || obX > VIEW_W + 80) continue;
      const box = this._obstacleBox(ob, kind);
      if (this._overlaps(tb, box)) {
        this.stumble(ob.kind === 'knife' ? 'carving knife' : ob.kind);
        ob.passed = true; // one hit per obstacle
        if (this.state !== 'playing') return;
      } else if (obX + kind.w < TURKEY_X - 40) {
        ob.passed = true;
        this.score += 10; // clean dodge bonus
      }
    }

    // Corn pickups.
    for (const corn of this.world.corns) {
      if (corn.got) continue;
      const cx = corn.x - this.scrollX;
      if (cx < -60 || cx > VIEW_W + 40) continue;
      const dx = cx - TURKEY_X;
      const dy = corn.y - (this.turkeyY - 46);
      if (Math.abs(dx) < 42 && Math.abs(dy) < 52) {
        corn.got = true;
        this.cornEaten += 1;
        this.score += corn.golden ? 100 : 25;
        // Corn buys breathing room: the farmer falls back a little.
        this.farmerGap = Math.min(420, this.farmerGap + (corn.golden ? 30 : 14));
        this.sound.pickup(corn.golden);
      }
    }

    if (this.distance >= GOAL_DISTANCE) this.escape();
  }

  _turkeyBox() {
    const h = this.sliding ? 42 : 96;
    const top = this.turkeyY - h;
    return { x: TURKEY_X - 34, y: top, w: 74, h };
  }

  _obstacleBox(ob, kind) {
    const x = ob.x - this.scrollX;
    if (ob.kind === 'knife') {
      // Hanging knife: only the swinging blade is dangerous; slide under it.
      const swing = Math.sin(this.time * 2.2 + ob.swing) * 0.45;
      const tipX = x + Math.sin(swing) * 90;
      return { x: tipX - 12, y: GROUND_Y - 150, w: 24, h: 150 };
    }
    if (ob.kind === 'oven') return { x, y: GROUND_Y - kind.h, w: kind.w, h: kind.h };
    return { x: x + 4, y: GROUND_Y - kind.h, w: kind.w - 8, h: kind.h };
  }

  _overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ---- input handling, per screen ----
  handleInput() {
    const input = this.input;
    if (input.wasPressed('Enter', ' ')) {
      if (this.state === 'title') this.start();
      else if (this.state === 'caught' || this.state === 'escaped') this.start();
    }
    if (input.wasPressed('r', 'R')) {
      if (this.state === 'caught' || this.state === 'escaped' || this.state === 'paused') this.start();
    }
    if (input.wasPressed('p', 'P', 'Escape')) this.togglePause();
    if (input.wasPressed('m', 'M')) {
      const muted = this.sound.toggleMute();
      this.announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (this.state === 'playing') {
      if (input.wasPressed(' ', 'ArrowUp', 'w', 'W')) this.jump();
      if (input.wasPressed('ArrowDown', 's', 'S')) this.slide();
      if (input.held('ArrowRight', 'd', 'D')) this.speed += 60 * 0.016;
    }
    // Mouse / touch buttons.
    if (this.state === 'title' && input.clickedIn({ x: 490, y: 470, w: 300, h: 64 })) {
      this.sound.click();
      this.start();
    }
    if ((this.state === 'caught' || this.state === 'escaped') && input.clickedIn({ x: 490, y: 500, w: 300, h: 64 })) {
      this.sound.click();
      this.start();
    }
    if (this.state === 'paused' && input.clickedIn({ x: 490, y: 420, w: 300, h: 64 })) {
      this.sound.click();
      this.togglePause();
    }
    if (this.state === 'playing' && input.anyClick()) {
      // A tap anywhere jumps (but not on the pause button).
      const c = input.clicks[0];
      if (!(c.x > 1180 && c.y < 70)) this.jump();
    }
    if (input.clickedIn({ x: 1180, y: 8, w: 92, h: 52 })) {
      const muted = this.sound.toggleMute();
      this.announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (this.state === 'playing' && input.clickedIn({ x: 1080, y: 8, w: 92, h: 52 })) {
      this.togglePause();
    }
  }

  // ---- rendering ----
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    drawScenery(ctx, VIEW_W, VIEW_H, GROUND_Y, this.stage, this.scrollX, this.time);

    // Corn stalks along the cornfield stage.
    if (this.stage === 1) {
      for (let i = 0; i < 10; i++) {
        const sx = ((i * 173 - this.scrollX * 0.9) % (VIEW_W + 120) + VIEW_W + 120) % (VIEW_W + 120) - 60;
        drawCornStalk(ctx, sx, GROUND_Y + 4, 120 + (i % 3) * 26, Math.sin(this.time + i) * 6);
      }
    }

    // Corn pickups.
    for (const corn of this.world.corns) {
      if (corn.got) continue;
      const cx = corn.x - this.scrollX;
      if (cx < -40 || cx > VIEW_W + 40) continue;
      drawCorn(ctx, cx, corn.y, corn.golden, this.time);
    }

    // Obstacles.
    for (const ob of this.world.obstacles) {
      const x = ob.x - this.scrollX;
      if (x < -220 || x > VIEW_W + 120) continue;
      if (ob.kind === 'fence') drawFence(ctx, x, GROUND_Y, OBSTACLE_KINDS.fence.w);
      else if (ob.kind === 'bale') drawHayBale(ctx, x + 42, GROUND_Y, 42);
      else if (ob.kind === 'pumpkin') drawPumpkin(ctx, x + 35, GROUND_Y, 34);
      else if (ob.kind === 'oven') drawOven(ctx, x, GROUND_Y, 120, 150, this.time * 3 + ob.swing);
      else if (ob.kind === 'knife') {
        const swing = Math.sin(this.time * 2.2 + ob.swing) * 0.45;
        drawKnife(ctx, x + 12, GROUND_Y - 60, swing, true);
      }
    }

    // Falling leaves.
    ctx.fillStyle = '#e07b2a';
    for (const leaf of this.world.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.spin * this.time);
      ctx.fillStyle = leaf.hue;
      ctx.fillRect(-leaf.size / 2, -leaf.size / 4, leaf.size, leaf.size / 2);
      ctx.restore();
    }

    // The farmer, chasing from the left.
    const farmerX = TURKEY_X - this.farmerGap - 40;
    const anger = Math.max(0, 1 - this.farmerGap / 300);
    drawFarmer(ctx, farmerX, GROUND_Y, this.farmerPhase, anger);
    if (this.state === 'playing' && this.farmerGap < 110) {
      drawBigText(ctx, 'HE\'S RIGHT BEHIND YOU!', VIEW_W / 2, 120, 30, '#ff5a3c', '#3a0d05');
    }

    // The turkey.
    drawTurkey(ctx, TURKEY_X, this.turkeyY, this.runPhase, this.sliding, this.hurtTimer > 0, 1);

    // HUD during play.
    if (this.state === 'playing' || this.state === 'paused') this._drawHud(ctx);

    // Stage banner.
    if (this.bannerTimer > 0 && (this.state === 'playing' || this.state === 'paused')) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.bannerTimer);
      drawBigText(ctx, this.stageBanner, VIEW_W / 2, 190, 54, '#fff3b0');
      ctx.restore();
    }

    // Spotted flash when hurt.
    if (this.spottedFlash > 0) {
      ctx.fillStyle = `rgba(193,39,45,${this.spottedFlash * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    if (this.state === 'title') this._drawTitle(ctx);
    if (this.state === 'paused') this._drawPaused(ctx);
    if (this.state === 'caught') this._drawEnd(ctx, false);
    if (this.state === 'escaped') this._drawEnd(ctx, true);
  }

  _drawHud(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    roundRect(ctx, 16, 12, 560, 58, 12);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${Math.floor(this.score)}`, 32, 42);
    ctx.fillText(`DIST ${Math.floor(this.distance)} m / ${GOAL_DISTANCE} m`, 230, 42);
    // Hearts, drawn as proper heart shapes.
    for (let i = 0; i < MAX_HEARTS; i++) {
      const hx = 506 + i * 28;
      ctx.fillStyle = i < this.hearts ? '#c1272d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, 52);
      ctx.bezierCurveTo(hx - 12, 40, hx - 12, 30, hx, 36);
      ctx.bezierCurveTo(hx + 12, 30, hx + 12, 40, hx, 52);
      ctx.fill();
    }
    // Stage + corn count, second line.
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    roundRect(ctx, 16, 78, 300, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${STAGES[this.stage].name}  ·  🌽 ${this.cornEaten}`, 30, 97);
    // Mute + pause buttons, top right.
    drawButton(ctx, { x: 1180, y: 8, w: 92, h: 52 }, this.sound.muted ? 'MUTED' : 'SOUND', false);
    drawButton(ctx, { x: 1080, y: 8, w: 92, h: 52 }, 'PAUSE', false);
    ctx.restore();
  }

  _drawTitle(ctx) {
    ctx.fillStyle = 'rgba(30,10,2,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBigText(ctx, 'GOBBLE RUN', VIEW_W / 2, 150, 92, '#ffd23f');
    drawBigText(ctx, 'A Thanksgiving Escape', VIEW_W / 2, 225, 36, '#fff3b0');
    ctx.save();
    ctx.fillStyle = '#fff8e7';
    ctx.font = '24px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Thanksgiving is coming — and YOU are the main course.', VIEW_W / 2, 300);
    ctx.fillText('Outrun Farmer Bram, dodge his fences, hay bales and ovens,', VIEW_W / 2, 336);
    ctx.fillText('slide under his carving knives, grab the corn — and reach the forest!', VIEW_W / 2, 372);
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('SPACE / ↑ jump      ↓ slide      P pause      M sound', VIEW_W / 2, 428);
    ctx.restore();
    drawButton(ctx, { x: 490, y: 470, w: 300, h: 64 }, '▶  START RUN', true);
    ctx.save();
    ctx.fillStyle = 'rgba(255,248,231,0.85)';
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Best score: ${Math.floor(this.best)}   ·   Escape at ${GOAL_DISTANCE} m`, VIEW_W / 2, 580);
    ctx.fillText('An original game — art, sound and code made for this bounty.', VIEW_W / 2, 612);
    ctx.restore();
  }

  _drawPaused(ctx) {
    ctx.fillStyle = 'rgba(30,10,2,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawBigText(ctx, 'PAUSED', VIEW_W / 2, 300, 64, '#fff3b0');
    ctx.save();
    ctx.fillStyle = '#fff8e7';
    ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('The turkey waits, panting. The farmer waits too…', VIEW_W / 2, 372);
    ctx.restore();
    drawButton(ctx, { x: 490, y: 420, w: 300, h: 64 }, 'RESUME', true);
  }

  _drawEnd(ctx, escaped) {
    ctx.fillStyle = escaped ? 'rgba(20,60,20,0.55)' : 'rgba(40,5,2,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (escaped) {
      drawBigText(ctx, 'ESCAPED!', VIEW_W / 2, 150, 84, '#7dff8a');
      drawBigText(ctx, 'The turkey made it to the forest!', VIEW_W / 2, 225, 32, '#fff3b0');
    } else {
      drawBigText(ctx, 'CAUGHT!', VIEW_W / 2, 150, 84, '#ff6a4d');
      drawBigText(ctx, 'Farmer Bram serves dinner tonight…', VIEW_W / 2, 225, 32, '#fff3b0');
      ctx.save();
      ctx.fillStyle = '#fff8e7';
      ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`(${this.endReason})`, VIEW_W / 2, 268);
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Score: ${Math.floor(this.score)}`, VIEW_W / 2, 330);
    ctx.font = '24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Distance: ${Math.floor(this.distance)} m    Corn: ${this.cornEaten}    Stumbles: ${this.stumbles}`, VIEW_W / 2, 378);
    ctx.fillText(`Best score: ${Math.floor(this.best)}`, VIEW_W / 2, 416);
    ctx.restore();
    drawButton(ctx, { x: 490, y: 500, w: 300, h: 64 }, '↻  RUN AGAIN', true);
    ctx.save();
    ctx.fillStyle = 'rgba(255,248,231,0.85)';
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press R or Enter to run again', VIEW_W / 2, 606);
    ctx.restore();
  }
}
