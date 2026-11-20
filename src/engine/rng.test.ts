import { describe, expect, it } from 'vitest';
import { nextRandom, pick, randomInt, shuffle } from './rng';

describe('rng', () => {
  it('est déterministe pour une même graine', () => {
    expect(nextRandom(123)).toEqual(nextRandom(123));
    expect(nextRandom(123)[0]).not.toBe(nextRandom(124)[0]);
  });

  it('produit des valeurs dans [0, 1)', () => {
    let s = 1;
    for (let i = 0; i < 1000; i++) {
      let v: number;
      [v, s] = nextRandom(s);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('randomInt couvre tout l’intervalle de façon à peu près uniforme', () => {
    const counts = [0, 0, 0, 0, 0, 0];
    let s = 7;
    for (let i = 0; i < 6000; i++) {
      let n: number;
      [n, s] = randomInt(s, 6);
      counts[n]!++;
    }
    for (const c of counts) expect(c).toBeGreaterThan(800);
  });

  it('shuffle renvoie une permutation sans modifier l’original', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const [mixed] = shuffle(99, items);
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...mixed].sort()).toEqual(items);
    expect(mixed).not.toEqual(items);
  });

  it('pick refuse une liste vide', () => {
    expect(() => pick(1, [])).toThrow();
  });
});
