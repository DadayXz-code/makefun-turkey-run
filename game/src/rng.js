// rng.js — small seeded random number generator for Gobble Run.
// Every run of the game that matters (screenshot shots, level layout) draws
// from this generator so a given seed always builds the same farm.
// The algorithm is mulberry32: a fast 32-bit generator with a full period
// for its state size, good enough for level layout and decoration, and
// fully deterministic across browsers and Node versions.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A tiny helper bundle so callers do not re-implement the same helpers.
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    seed: seed >>> 0,
    // Float in [min, max).
    range(min, max) {
      return min + next() * (max - min);
    },
    // Integer in [min, max] inclusive.
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    // Pick one element of an array.
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // True with probability p (0..1).
    chance(p) {
      return next() < p;
    },
  };
}
