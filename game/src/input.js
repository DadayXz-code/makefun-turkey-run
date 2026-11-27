// input.js — keyboard, mouse and touch for Gobble Run.
// The game is played with keyboard and mouse: arrows/WASD/Space to move,
// Enter to start, P to pause, M to mute. Touch taps the on-screen buttons
// and taps the canvas to jump. This module only records intent; game.js
// decides what each intent does in the current screen.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.clicks = [];
    this.onFirstGesture = null;
    this._gestured = false;
    this._bind();
  }

  _noteGesture() {
    if (!this._gestured) {
      this._gestured = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this._noteGesture();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    const tap = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
      this.clicks.push({ x, y });
      this._noteGesture();
    };
    this.canvas.addEventListener('pointerdown', tap);
    window.addEventListener('blur', () => this.keys.clear());
  }

  // True only on the frame the key went down (consume after reading).
  wasPressed(...names) {
    return names.some((n) => this.pressed.has(n));
  }

  held(...names) {
    return names.some((n) => this.keys.has(n));
  }

  // Drain one-shot state at the end of each frame.
  endFrame() {
    this.pressed.clear();
    this.clicks.length = 0;
  }

  // Was a click inside this rectangle (canvas coordinates) this frame?
  clickedIn(rect) {
    return this.clicks.some(
      (c) => c.x >= rect.x && c.x <= rect.x + rect.w && c.y >= rect.y && c.y <= rect.y + rect.h,
    );
  }

  // Was there any click/tap on the canvas this frame?
  anyClick() {
    return this.clicks.length > 0;
  }
}
