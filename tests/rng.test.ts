import { describe, expect, it } from 'vitest';
import { computeChecksum, createRng, hashSeedString, SeededNoise } from '../src/core/rng';

describe('Seeded RNG & Noise', () => {
  it('produces identical sequences for the same seed', () => {
    const a = createRng(202701);
    const b = createRng(202701);
    for (let i = 0; i < 20; i++) {
      expect(a()).toBe(b());
    }
  });

  it('hashes string seeds deterministically', () => {
    expect(hashSeedString('vsmart-world')).toBe(hashSeedString('vsmart-world'));
    expect(hashSeedString('12345')).toBe(12345);
    expect(hashSeedString('alpha')).not.toBe(hashSeedString('beta'));
  });

  it('generates deterministic bounded 2D/3D noise', () => {
    const n1 = new SeededNoise(42);
    const n2 = new SeededNoise(42);
    const v1 = n1.fbm2D(12.3, -4.5, 4);
    const v2 = n2.fbm2D(12.3, -4.5, 4);
    expect(v1).toBe(v2);
    expect(v1).toBeGreaterThanOrEqual(-1.1);
    expect(v1).toBeLessThanOrEqual(1.1);
  });

  it('computes stable checksums and detects tampering', () => {
    const c1 = computeChecksum('{"coins":10}');
    const c2 = computeChecksum('{"coins":10}');
    const c3 = computeChecksum('{"coins":9999}');
    expect(c1).toBe(c2);
    expect(c1).not.toBe(c3);
  });
});
