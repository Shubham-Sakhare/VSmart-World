/**
 * Deterministic seeded PRNG (Mulberry32) and fast 2D/3D value/gradient noise.
 * Same seed always produces the exact same world across browsers and devices.
 */

export function hashSeedString(input: string): number {
  let h = 2166136261 >>> 0;
  const trimmed = input.trim();
  if (/^-?\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isSafeInteger(n)) return (n >>> 0) || 1337;
  }
  for (let i = 0; i < trimmed.length; i++) {
    h ^= trimmed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 42069;
}

export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2D(x: number, z: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function hash3D(x: number, y: number, z: number, seed: number): number {
  let h =
    Math.imul(x | 0, 374761393) +
    Math.imul(y | 0, 2147483647) +
    Math.imul(z | 0, 668265263) +
    Math.imul(seed | 0, 1442695041);
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export class SeededNoise {
  readonly seed: number;

  constructor(seed: number) {
    this.seed = seed | 0;
  }

  /** Smooth 2D noise in range [-1, 1] */
  noise2D(x: number, z: number, salt = 0): number {
    const xi = Math.floor(x);
    const zi = Math.floor(z);
    const xf = x - xi;
    const zf = z - zi;
    const u = fade(xf);
    const v = fade(zf);
    const s = this.seed + Math.imul(salt, 1013904223);

    const n00 = hash2D(xi, zi, s) * 2 - 1;
    const n10 = hash2D(xi + 1, zi, s) * 2 - 1;
    const n01 = hash2D(xi, zi + 1, s) * 2 - 1;
    const n11 = hash2D(xi + 1, zi + 1, s) * 2 - 1;

    return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
  }

  /** Smooth 3D noise in range [-1, 1] */
  noise3D(x: number, y: number, z: number, salt = 0): number {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    const u = fade(x - xi);
    const v = fade(y - yi);
    const w = fade(z - zi);
    const s = this.seed + Math.imul(salt, 1664525);

    const c000 = hash3D(xi, yi, zi, s) * 2 - 1;
    const c100 = hash3D(xi + 1, yi, zi, s) * 2 - 1;
    const c010 = hash3D(xi, yi + 1, zi, s) * 2 - 1;
    const c110 = hash3D(xi + 1, yi + 1, zi, s) * 2 - 1;
    const c001 = hash3D(xi, yi, zi + 1, s) * 2 - 1;
    const c101 = hash3D(xi + 1, yi, zi + 1, s) * 2 - 1;
    const c011 = hash3D(xi, yi + 1, zi + 1, s) * 2 - 1;
    const c111 = hash3D(xi + 1, yi + 1, zi + 1, s) * 2 - 1;

    const x00 = lerp(c000, c100, u);
    const x10 = lerp(c010, c110, u);
    const x01 = lerp(c001, c101, u);
    const x11 = lerp(c011, c111, u);

    return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
  }

  /** Fractal Brownian Motion 2D in approximate range [-1, 1] */
  fbm2D(x: number, z: number, octaves = 4, lacunarity = 2.0, gain = 0.5, salt = 0): number {
    let sum = 0;
    let amp = 0.5;
    let freq = 1.0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * this.noise2D(x * freq, z * freq, salt + i * 31);
      norm += amp;
      freq *= lacunarity;
      amp *= gain;
    }
    return norm > 0 ? sum / norm : 0;
  }

  /** Ridged multifractal 2D in [0, 1] for crisp mountain peaks */
  ridged2D(x: number, z: number, octaves = 3, salt = 0): number {
    let sum = 0;
    let amp = 0.5;
    let freq = 1.0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      const n = 1 - Math.abs(this.noise2D(x * freq, z * freq, salt + i * 17));
      sum += amp * n * n;
      norm += amp;
      freq *= 2.05;
      amp *= 0.5;
    }
    return norm > 0 ? sum / norm : 0;
  }
}

export function computeChecksum(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'));
}
