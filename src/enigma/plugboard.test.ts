import { describe, expect, it } from 'vitest';
import { formatPlugboard, identityPlugboard, parsePlugboard, randomPlugboardPairs } from './plugboard';

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

describe('parsePlugboard', () => {
  it('returns the identity board for empty input', () => {
    const parsed = parsePlugboard('   ');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.plugboard).toEqual(identityPlugboard());
    expect(parsed.pairs).toEqual([]);
  });

  it('accepts pairs in either case with any whitespace', () => {
    const parsed = parsePlugboard('av  BS\ncg');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.pairs).toEqual([
      [0, 21],
      [1, 18],
      [2, 6],
    ]);
    expect(parsed.plugboard[0]).toBe(21);
    expect(parsed.plugboard[21]).toBe(0);
    expect(parsed.plugboard[3]).toBe(3);
  });

  it('accepts 13 pairs and rejects 14', () => {
    const thirteen = parsePlugboard('AB CD EF GH IJ KL MN OP QR ST UV WX YZ');
    expect(thirteen.ok).toBe(true);

    const fourteen = parsePlugboard('AB CD EF GH IJ KL MN OP QR ST UV WX YZ AO');
    expect(fourteen.ok).toBe(false);
    if (fourteen.ok) return;
    expect(fourteen.error.code).toBe('duplicate');
  });

  it('rejects half a pair and reports odd length', () => {
    const parsed = parsePlugboard('AB C');
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.error).toEqual({ code: 'odd' });
  });

  it('rejects a letter connected to itself', () => {
    const parsed = parsePlugboard('AB CC');
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.error).toEqual({ code: 'same-letter', letter: 'C' });
  });

  it('rejects a letter used twice', () => {
    const parsed = parsePlugboard('AB AC');
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.error).toEqual({ code: 'duplicate', letter: 'A' });
  });

  it('rejects characters outside A-Z', () => {
    const parsed = parsePlugboard('AB C1');
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.error).toEqual({ code: 'invalid-char', char: '1' });
  });
});

describe('randomPlugboardPairs', () => {
  it('creates exactly the requested number of valid, disjoint pairs', () => {
    const rng = seeded(1943);
    for (const count of [0, 1, 6, 10, 13]) {
      const text = randomPlugboardPairs(count, rng);
      const parsed = parsePlugboard(text);
      expect(parsed.ok, text).toBe(true);
      if (!parsed.ok) return;
      expect(parsed.pairs).toHaveLength(count);
      const letters = text.replace(/\s+/g, '');
      expect(letters).toHaveLength(count * 2);
      expect(new Set(letters).size).toBe(count * 2);
      for (const [a, b] of parsed.pairs) expect(a).not.toBe(b);
    }
  });

  it('is deterministic for a given rng and varies across calls otherwise', () => {
    expect(randomPlugboardPairs(10, seeded(7))).toBe(randomPlugboardPairs(10, seeded(7)));
    expect(randomPlugboardPairs(10, seeded(7))).not.toBe(randomPlugboardPairs(10, seeded(8)));
  });

  it('rejects counts outside 0..13', () => {
    expect(() => randomPlugboardPairs(14)).toThrow(RangeError);
    expect(() => randomPlugboardPairs(-1)).toThrow(RangeError);
    expect(() => randomPlugboardPairs(2.5)).toThrow(RangeError);
  });

  it('formats pairs in uppercase with single spaces', () => {
    expect(formatPlugboard([[0, 1], [25, 2]])).toBe('AB ZC');
  });
});
