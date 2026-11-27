// art.js — every picture in Gobble Run is drawn with canvas paths.
// No image files are shipped: the turkey, the farmer, the barn, the fences,
// the pumpkins, the oven and the carving knives are all original vector art
// painted here in one autumn palette, so the game needs no network at all.
export const PALETTE = {
  skyTop: '#ffb347',
  skyMid: '#ff8c42',
  skyLow: '#ffd9a0',
  sun: '#fff3b0',
  hillFar: '#c98a4b',
  hillNear: '#a9713a',
  ground: '#8a5a2b',
  grass: '#7da23c',
  barnRed: '#b3402e',
  barnDark: '#7e2a1e',
  wood: '#6b4423',
  feather: '#8d5a2b',
  featherDark: '#6e421d',
  body: '#a06a35',
  head: '#e8c39a',
  beak: '#e07b39',
  wattle: '#c1272d',
  farmerShirt: '#3f6fb5',
  farmerHat: '#5b3a1e',
  oven: '#4a4a52',
  knife: '#dfe6ea',
  corn: '#ffd23f',
};

// Draw the hero turkey at (x, y) — y is the ground line under its feet.
// runPhase drives the leg swing; sliding squashes the body low.
export function drawTurkey(ctx, x, y, runPhase, sliding, hurt, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (hurt && Math.floor(performance.now() / 90) % 2 === 0) ctx.globalAlpha = 0.45;

  const legSwing = Math.sin(runPhase) * (sliding ? 4 : 14);
  const bodyY = sliding ? -26 : -40 - Math.abs(Math.sin(runPhase)) * 3;

  // Tail feathers: a fan of five brown plumes.
  ctx.save();
  ctx.translate(-26, bodyY - 6);
  ctx.rotate(sliding ? -0.5 : -0.15);
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.feather : PALETTE.featherDark;
    ctx.beginPath();
    ctx.ellipse(-16, -14, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(-16, -30, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Legs.
  ctx.strokeStyle = '#d97b2f';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, bodyY + 16);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(8, bodyY + 16);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  // Soft ground shadow so the turkey reads as standing on the farm.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body.
  ctx.fillStyle = PALETTE.body;
  ctx.beginPath();
  ctx.ellipse(0, bodyY, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.featherDark;
  ctx.beginPath();
  ctx.ellipse(-4, bodyY + 8, 26, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = PALETTE.feather;
  ctx.beginPath();
  ctx.ellipse(-2, bodyY - 2, 20, 13, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head.
  const headY = sliding ? bodyY - 26 : bodyY - 38;
  ctx.fillStyle = PALETTE.head;
  ctx.beginPath();
  ctx.ellipse(24, headY + 8, 8, 16, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(28, headY - 6, 13, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(32, headY - 8, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(38, headY - 8);
  ctx.lineTo(50, headY - 3);
  ctx.lineTo(38, headY + 1);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(40, headY + 6, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Snood over the beak.
  ctx.strokeStyle = PALETTE.wattle;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(38, headY - 10);
  ctx.quadraticCurveTo(44, headY - 2, 40, headY + 2);
  ctx.stroke();

  ctx.restore();
}

// Draw the chasing farmer at (x, y), y the ground line. He runs with a
// pitchfork and gets redder (angrier) the closer he is to the turkey.
export function drawFarmer(ctx, x, y, runPhase, anger) {
  ctx.save();
  ctx.translate(x, y);
  const legSwing = Math.sin(runPhase) * 13;
  const bob = Math.abs(Math.sin(runPhase)) * 3;

  // Legs (overalls).
  ctx.strokeStyle = '#2e4a6b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -52 + bob * 0);
  ctx.lineTo(-4 + legSwing, 0);
  ctx.moveTo(6, -52);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();

  // Body: blue shirt, round belly.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.beginPath();
  ctx.ellipse(0, -78 + bob * -0.4, 24, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  // Overalls straps.
  ctx.strokeStyle = '#2e4a6b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-10, -100);
  ctx.lineTo(-8, -72);
  ctx.moveTo(10, -100);
  ctx.lineTo(8, -72);
  ctx.stroke();

  // Arm reaching forward, holding the pitchfork.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(12, -92);
  ctx.lineTo(34, -76 + Math.sin(runPhase * 2) * 3);
  ctx.stroke();

  // Pitchfork.
  ctx.strokeStyle = '#8a8f96';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(34, -104);
  ctx.lineTo(44, -58);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(38, -100);
  ctx.lineTo(44, -112);
  ctx.moveTo(42, -102);
  ctx.lineTo(49, -112);
  ctx.moveTo(34, -100);
  ctx.lineTo(39, -112);
  ctx.stroke();

  // Head, angrier (redder) as anger grows 0..1.
  const skin = anger > 0.6 ? '#e0785a' : anger > 0.3 ? '#e8a06a' : '#f0c08a';
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(2, -116, 15, 0, Math.PI * 2);
  ctx.fill();
  // Moustache.
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath();
  ctx.ellipse(6, -110, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye, glaring forward.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(9, -120, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -128, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -132, 13, 9, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

// One fence panel: two posts and two rails.
export function drawFence(ctx, x, y, w) {
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x, y - 56, 8, 56);
  ctx.fillRect(x + w - 8, y - 56, 8, 56);
  ctx.fillRect(x, y - 50, w, 8);
  ctx.fillRect(x, y - 26, w, 8);
}

// A hay bale: golden cylinder with banding.
export function drawHayBale(ctx, x, y, r) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(x, y - r, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a87c1f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - r, r - 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - r, r - 15, 0, Math.PI * 2);
  ctx.stroke();
}

// A pumpkin with a stem, sitting on the ground line.
export function drawPumpkin(ctx, x, y, r) {
  ctx.fillStyle = '#e07b2a';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.7, r, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b85c14';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.ellipse(x + i * r * 0.4, y - r * 0.7, r * 0.45, r * 0.7, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3f7a2a';
  ctx.fillRect(x - 3, y - r * 1.5, 6, 12);
}

// The dreaded oven: a big black box with a glowing door and a chimney.
export function drawOven(ctx, x, y, w, h, glow) {
  ctx.fillStyle = PALETTE.oven;
  ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = '#33333a';
  ctx.fillRect(x + 8, y - h + 8, w - 16, 26);
  // Glowing door.
  const g = 0.55 + 0.45 * Math.sin(glow);
  ctx.fillStyle = `rgba(255, ${Math.floor(90 + 80 * g)}, 20, ${0.75 + 0.25 * g})`;
  ctx.fillRect(x + 14, y - h + 44, w - 28, h - 58);
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 14, y - h + 44, w - 28, h - 58);
  // Chimney with smoke puffs.
  ctx.fillStyle = '#3a3a41';
  ctx.fillRect(x + w - 30, y - h - 34, 20, 36);
  ctx.fillStyle = 'rgba(220,220,220,0.5)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + w - 20 + Math.sin(glow * 2 + i) * 8, y - h - 44 - i * 16, 7 + i * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A carving knife: hanging from a string (swings) or stuck in the ground.
export function drawKnife(ctx, x, y, angle, hanging) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (hanging) {
    ctx.strokeStyle = '#e8e0c8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -110);
    ctx.lineTo(0, -34);
    ctx.stroke();
  }
  // Blade.
  ctx.fillStyle = PALETTE.knife;
  ctx.beginPath();
  ctx.moveTo(-7, -34);
  ctx.lineTo(7, -34);
  ctx.lineTo(10, 22);
  ctx.quadraticCurveTo(0, 34, -10, 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa4ab';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(0, 24);
  ctx.stroke();
  // Handle.
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(-8, -52, 16, 20);
  ctx.restore();
}

// A corn cob pickup, bobbing gently.
export function drawCorn(ctx, x, y, golden, t) {
  const bob = Math.sin(t * 3 + x) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = golden ? '#ffe066' : PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 18, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = golden ? '#c9a227' : '#c98f1b';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-6 + i * 6, -14);
    ctx.lineTo(-6 + i * 6, 14);
    ctx.stroke();
  }
  ctx.fillStyle = '#3f7a2a';
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.lineTo(0, 26);
  ctx.lineTo(8, 12);
  ctx.closePath();
  ctx.fill();
  if (golden) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i++) {
      const a = t * 2 + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 16, Math.sin(a) * 16, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// A corn stalk for the cornfield stage background.
export function drawCornStalk(ctx, x, y, h, sway) {
  ctx.strokeStyle = '#5d8a2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway, y - h / 2, x + sway * 1.6, y - h);
  ctx.stroke();
  ctx.fillStyle = '#6fae3a';
  for (const [dx, dy, rot] of [[-14, -h * 0.4, -0.7], [12, -h * 0.6, 0.7], [-10, -h * 0.8, -0.9]]) {
    ctx.save();
    ctx.translate(x + dx * 0.4, y + dy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(x + sway, y - h * 0.55, 7, 14, 0.2, 0, Math.PI * 2);
  ctx.fill();
}

// The farmhouse scene: sky, sun, clouds, barn, hills and ground.
// stage: 0 farmyard, 1 cornfield, 2 kitchen. scrollX moves the parallax.
export function drawScenery(ctx, w, h, groundY, stage, scrollX, time) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, stage === 2 ? '#7a4a3a' : PALETTE.skyTop);
  sky.addColorStop(0.55, stage === 2 ? '#a86a4a' : PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Sun.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(w - 170, 96, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,243,176,0.35)';
  ctx.beginPath();
  ctx.arc(w - 170, 96, 62, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(255,244,220,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 - scrollX * 0.08 + time * 6) % (w + 260) + w + 260) % (w + 260) - 130;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36, cy + 7, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far hills.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= w; x += 40) {
    ctx.lineTo(x, groundY - 70 - Math.sin((x + scrollX * 0.15) * 0.006) * 34);
  }
  ctx.lineTo(w, groundY);
  ctx.closePath();
  ctx.fill();

  // The red barn, parked in the farmyard (stage 0) and fading out later.
  if (stage === 0) {
    const bx = 880 - scrollX * 0.3;
    if (bx > -260 && bx < w + 40) {
      ctx.fillStyle = PALETTE.barnRed;
      ctx.fillRect(bx, groundY - 190, 220, 190);
      ctx.fillStyle = PALETTE.barnDark;
      ctx.beginPath();
      ctx.moveTo(bx - 14, groundY - 190);
      ctx.lineTo(bx + 110, groundY - 268);
      ctx.lineTo(bx + 234, groundY - 190);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5e6c8';
      ctx.fillRect(bx + 78, groundY - 120, 64, 120);
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx + 78, groundY - 120);
      ctx.lineTo(bx + 142, groundY);
      ctx.moveTo(bx + 142, groundY - 120);
      ctx.lineTo(bx + 78, groundY);
      ctx.stroke();
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(bx + 22, groundY - 160, 34, 30);
      ctx.fillRect(bx + 164, groundY - 160, 34, 30);
    }
  }

  // Near hill band.
  ctx.fillStyle = stage === 2 ? '#6b4a35' : PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= w; x += 40) {
    ctx.lineTo(x, groundY - 26 - Math.sin((x + scrollX * 0.35) * 0.01) * 12);
  }
  ctx.lineTo(w, groundY);
  ctx.closePath();
  ctx.fill();

  // Ground.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, groundY, w, 10);
  // Dirt speckles scrolling with the world.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 26; i++) {
    const sx = ((i * 173 - scrollX) % (w + 60) + w + 60) % (w + 60) - 30;
    ctx.fillRect(sx, groundY + 18 + ((i * 37) % 70), 14, 4);
  }
}

// A round button with a label, drawn on canvas (mouse/touch friendly).
export function drawButton(ctx, rect, label, accent) {
  ctx.save();
  ctx.fillStyle = accent ? '#c1272d' : 'rgba(20,12,6,0.72)';
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Big outlined title text, readable over the busy farm scene.
export function drawBigText(ctx, text, x, y, size, color, outline) {
  ctx.save();
  ctx.font = `900 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 8);
  ctx.strokeStyle = outline || '#3a1c05';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color || '#fff3b0';
  ctx.fillText(text, x, y);
  ctx.restore();
}
