import { describe, expect, it } from 'vitest';
import {
  encryptText,
  identityPlugboard,
  parsePlugboard,
  prepareText,
  type Machine,
  type M3Machine,
} from './index';

function machine(overrides: Partial<M3Machine> = {}): M3Machine {
  return {
    kind: 'M3',
    rotors: ['I', 'II', 'III'],
    rings: [0, 0, 0],
    positions: [0, 0, 0],
    reflector: 'B',
    plugboard: identityPlugboard(),
    ...overrides,
  };
}

describe('prepareText', () => {
  it('uppercases ASCII letters and leaves punctuation alone in English mode', () => {
    expect(prepareText('Hello, World! 1943', 'en')).toBe('HELLO, WORLD! 1943');
  });

  it('applies the historical German digraphs before the rotors', () => {
    expect(prepareText('Über Ärger, Fräulein – Straße, groß. 5', 'de')).toBe(
      'UEBER AERGER, FRAEULEIN – STRASSE, GROSS. 5',
    );
  });

  it('handles uppercase umlauts and the capital sharp s', () => {
    expect(prepareText('ÄÖÜ ẞ ß', 'de')).toBe('AEOEUE SS SS');
  });

  it('normalizes decomposed umlauts', () => {
    expect(prepareText('u\u0308ber', 'de')).toBe('UEBER');
  });
});

describe('encryptText', () => {
  it('passes non A-Z characters through untouched and does not step for them', () => {
    const plain = 'AA AA';
    const compact = 'AAAA';
    const a = encryptText(machine(), plain, 'en');
    const b = encryptText(machine(), compact, 'en');
    expect(a.output).toBe(`${b.output.slice(0, 2)} ${b.output.slice(2)}`);
    expect(a.letters).toBe(4);
    expect(a.machine.positions).toEqual(b.machine.positions);
  });

  it('counts transliterated letters through the rotors in German mode', () => {
    const result = encryptText(machine(), 'Ä', 'de');
    expect(result.letters).toBe(2);
    expect(result.output).toHaveLength(2);
    expect(result.machine.positions[2]).toBe(2);
  });

  it('round-trips English text with punctuation', () => {
    const text = 'Attack at dawn — 05:30! (Bring coffee.)';
    const start = machine({
      rotors: ['IV', 'VII', 'II'],
      rings: [2, 17, 9],
      positions: [5, 12, 23],
      reflector: 'C',
    });
    const encrypted = encryptText(start, text, 'en');
    expect(encrypted.output).toMatch(/^[A-Z ,\-—:!().0-9]+$/);
    expect(encrypted.output).not.toBe(text);

    const decrypted = encryptText(start, encrypted.output, 'en');
    expect(decrypted.output).toBe(text.toUpperCase());
  });

  it('round-trips German text and returns the transliterated spelling', () => {
    const text = 'Über die Straße, Fräulein!';
    const start = machine({ rings: [4, 4, 4], positions: [1, 2, 3] });
    const encrypted = encryptText(start, text, 'de');
    expect(encrypted.letters).toBe('UEBERDIESTRASSEFRAEULEIN'.length);
    const decrypted = encryptText(start, encrypted.output, 'de');
    expect(decrypted.output).toBe('UEBER DIE STRASSE, FRAEULEIN!');
  });

  it('matches the oracle for M4 with a plugboard and preserves spaces', () => {
    const parsed = parsePlugboard('AV BS CG');
    if (!parsed.ok) throw new Error('bad fixture');
    const start: Machine = {
      kind: 'M4',
      rotors: ['II', 'IV', 'V'],
      rings: [3, 0, 12],
      positions: [7, 21, 9],
      reflector: 'C-thin',
      greek: 'Gamma',
      greekRing: 11,
      greekPosition: 4,
      plugboard: parsed.plugboard,
    };
    const text = 'Kriegsmarine';
    const encrypted = encryptText(start, text, 'de');
    const decrypted = encryptText(start, encrypted.output, 'de');
    expect(decrypted.output).toBe('KRIEGSMARINE');
    expect(decrypted.letters).toBe(text.length);
  });

  it('is deterministic for the same settings and text', () => {
    const start = machine({ positions: [3, 9, 14] });
    const text = 'The quick brown fox jumps over the lazy dog.';
    expect(encryptText(start, text, 'en').output).toBe(encryptText(start, text, 'en').output);
  });

  it('keeps the state untouched when there are no machine letters', () => {
    const start = machine({ positions: [3, 9, 14] });
    const result = encryptText(start, '12345 — !?', 'en');
    expect(result.output).toBe('12345 — !?');
    expect(result.letters).toBe(0);
    expect(result.machine).toEqual(start);
  });
});
