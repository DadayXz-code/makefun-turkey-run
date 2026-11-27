// main.js — bootstrap for Gobble Run.
// Sizes the canvas to the window, wires input and sound to the game, runs
// the fixed-step loop, and (only with ?shot= in the URL) renders one frozen
// deterministic frame for the entry's screenshots. The game itself needs
// no network: every module it loads lives under game/.
import { Game, VIEW_W, VIEW_H } from './game.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

const input = new Input(canvas);
const sound = new SoundEngine();
const game = new Game(canvas, input, sound);

input.onFirstGesture = () => sound.unlock();

// Test hook: the automated checks drive the game through this handle.
// (Harmless in play; it only exposes the same state the HUD already shows.)
window.__gobbleRun = game;

// Surface unexpected page errors in the status line, so a broken build
// announces itself instead of failing silently behind the canvas.
window.addEventListener('error', (e) => {
  const el = document.getElementById('status');
  if (el) el.textContent = `Game error: ${e.message}`;
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (shot) {
  // Screenshot mode: one composed frame, frozen — no loop, no timers.
  applyShot(game, shot, seed);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.handleInput();
    game.update(dt);
    game.render();
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
