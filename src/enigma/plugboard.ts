import { ALPHABET, letterToNumber } from './data';
import type { Letter } from './types';

export type PlugboardError =
  | { code: 'invalid-char'; char: string }
  | { code: 'odd' }
  | { code: 'same-letter'; letter: string }
  | { code: 'duplicate'; letter: string }
  | { code: 'too-many' };

export type ParsedPlugboard =
  | { ok: true; plugboard: Letter[]; pairs: [Letter, Letter][] }
  | { ok: false; error: PlugboardError };

export const MAX_PLUGBOARD_PAIRS = 13;

export function identityPlugboard(): Letter[] {
  return Array.from({ length: 26 }, (_, i) => i);
}

export function parsePlugboard(input: string): ParsedPlugboard {
  // Ignore whitespace; everything else must be a letter (either case).
  const compact = input.replace(/\s+/g, '');
  const letters: string[] = [];
  for (const raw of compact) {
    const ch = raw.toUpperCase();
    if (!ALPHABET.includes(ch)) {
      return { ok: false, error: { code: 'invalid-char', char: raw } };
    }
    letters.push(ch);
  }

  if (letters.length % 2 !== 0) return { ok: false, error: { code: 'odd' } };

  const used = new Set<string>();
  const plugboard = identityPlugboard();
  const pairs: [Letter, Letter][] = [];

  for (let i = 0; i < letters.length; i += 2) {
    const a = letters[i];
    const b = letters[i + 1];
    if (a === b) {
      return { ok: false, error: { code: 'same-letter', letter: a } };
    }
    for (const letter of [a, b]) {
      if (used.has(letter)) {
        return { ok: false, error: { code: 'duplicate', letter } };
      }
      used.add(letter);
    }
    const ai = letterToNumber(a);
    const bi = letterToNumber(b);
    plugboard[ai] = bi;
    plugboard[bi] = ai;
    pairs.push([ai, bi]);
  }

  if (pairs.length > MAX_PLUGBOARD_PAIRS) {
    return { ok: false, error: { code: 'too-many' } };
  }

  return { ok: true, plugboard, pairs };
}

export function formatPlugboard(pairs: readonly [Letter, Letter][]): string {
  return pairs
    .map(([a, b]) => `${String.fromCharCode(a + 65)}${String.fromCharCode(b + 65)}`)
    .join(' ');
}

/** Pick `count` disjoint letter pairs at random and format them as plugboard text. */
export function randomPlugboardPairs(count: number, rng: () => number = Math.random): string {
  if (!Number.isInteger(count) || count < 0 || count > MAX_PLUGBOARD_PAIRS) {
    throw new RangeError(`plugboard pairs must be an integer from 0 to ${MAX_PLUGBOARD_PAIRS}`);
  }
  const pool = identityPlugboard();
  const total = count * 2;
  for (let i = 0; i < total; i += 1) {
    const j = Math.min(pool.length - 1, i + Math.floor(rng() * (pool.length - i)));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  const pairs: [Letter, Letter][] = [];
  for (let i = 0; i < total; i += 2) pairs.push([pool[i]!, pool[i + 1]!]);
  return formatPlugboard(pairs);
}
