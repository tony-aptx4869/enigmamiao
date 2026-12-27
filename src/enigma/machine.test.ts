import { describe, expect, it } from 'vitest';
import vectors from './__fixtures__/oracle-vectors.json';
import {
  encodeChar,
  encryptText,
  identityPlugboard,
  letterToNumber,
  parsePlugboard,
  REFLECTORS,
  ROTORS,
  numberToLetter,
  step,
  type GreekRotorId,
  type Machine,
  type M3Machine,
  type M4Machine,
  type MovingRotorId,
  type Triple,
} from './index';

function m3(overrides: Partial<M3Machine> = {}): M3Machine {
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

function m4(overrides: Partial<M4Machine> = {}): M4Machine {
  return {
    kind: 'M4',
    rotors: ['I', 'II', 'III'],
    rings: [0, 0, 0],
    positions: [0, 0, 0],
    reflector: 'B-thin',
    greek: 'Beta',
    greekRing: 0,
    greekPosition: 0,
    plugboard: identityPlugboard(),
    ...overrides,
  };
}

function display(machine: Machine): string {
  const moving = machine.positions.map(numberToLetter).join('');
  return machine.kind === 'M4' ? numberToLetter(machine.greekPosition) + moving : moving;
}

interface OracleVector {
  name: string;
  kind: 'M3' | 'M4';
  rotors: string[];
  rings: number[];
  positions: number[];
  reflector: string;
  plugboard: string;
  greek: string | null;
  greekRing: number;
  greekPosition: number;
  plaintext: string;
  ciphertext: string;
  finalDisplay: string;
}

function fromVector(v: OracleVector): Machine {
  const plug = parsePlugboard(v.plugboard);
  if (!plug.ok) throw new Error(`fixture plugboard invalid: ${v.name}`);
  const base = {
    rotors: [...v.rotors] as Triple<MovingRotorId>,
    rings: [...v.rings] as Triple<number>,
    positions: [...v.positions] as Triple<number>,
    plugboard: plug.plugboard,
  };
  if (v.kind === 'M3') {
    return { ...base, kind: 'M3', reflector: v.reflector as 'B' | 'C' };
  }
  return {
    ...base,
    kind: 'M4',
    reflector: v.reflector as 'B-thin' | 'C-thin',
    greek: v.greek as GreekRotorId,
    greekRing: v.greekRing,
    greekPosition: v.greekPosition,
  };
}

function rotateLetters(machine: Machine, count: number): Machine {
  let current = machine;
  for (let i = 0; i < count; i += 1) current = step(current);
  return current;
}

describe('published test vectors', () => {
  it('I II III / UKW-B / ring AAA / start AAA / no plugboard turns AAAAA into BDZGO', () => {
    const result = encryptText(m3(), 'AAAAA', 'en');
    expect(result.output).toBe('BDZGO');
    expect(display(result.machine)).toBe('AAF');
  });

  it('ring settings BBB turn AAAAA into EWTYX', () => {
    const result = encryptText(m3({ rings: [1, 1, 1] }), 'AAAAA', 'en');
    expect(result.output).toBe('EWTYX');
  });
});

describe('stepping', () => {
  it('shows the double-stepping sequence from ADU', () => {
    let machine: Machine = m3({ positions: [0, 3, 20] });
    const seen: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      const result = encodeChar(machine, 'A');
      machine = result.machine;
      seen.push(machine.positions.map(numberToLetter).join(''));
    }
    expect(seen).toEqual(['ADV', 'AEW', 'BFX', 'BFY', 'BFZ', 'BFA']);
  });

  it('always advances the right rotor by one', () => {
    for (let i = 0; i < 30; i += 1) {
      const before = m3({ positions: [5, 5, 24] });
      const after = step(before);
      expect(after.positions[2]).toBe((before.positions[2] + 1) % 26);
    }
  });

  it('steps the left rotor only when the middle rotor sits on its notch', () => {
    const notAtNotch = step(m3({ rotors: ['I', 'II', 'III'], positions: [7, 3, 0] }));
    expect(notAtNotch.positions[0]).toBe(7);

    const middleAtNotch = step(m3({ rotors: ['I', 'II', 'III'], positions: [7, 4, 0] }));
    expect(middleAtNotch.positions).toEqual([8, 5, 1]);
  });

  it('turns the middle rotor when a two-notch rotor reaches Z or M', () => {
    const atZ = step(m3({ rotors: ['I', 'VI', 'VI'], positions: [0, 0, 25] }));
    expect(atZ.positions).toEqual([0, 1, 0]);

    const atM = step(m3({ rotors: ['I', 'VI', 'VI'], positions: [0, 0, 12] }));
    expect(atM.positions).toEqual([0, 1, 13]);

    const neither = step(m3({ rotors: ['I', 'VI', 'VI'], positions: [0, 0, 5] }));
    expect(neither.positions).toEqual([0, 0, 6]);
  });

  it('keeps turnover window letters independent of the ring setting', () => {
    for (const ring of [0, 1, 7, 25]) {
      const stepped = step(m3({ rotors: ['I', 'II', 'III'], rings: [ring, ring, ring], positions: [0, 3, 21] }));
      expect(stepped.positions).toEqual([0, 4, 22]);
    }
  });

  it('never turns the M4 Greek rotor', () => {
    let machine: Machine = m4({ greekPosition: 9, positions: [0, 4, 20] });
    for (let i = 0; i < 200; i += 1) {
      machine = step(machine);
      if (machine.kind === 'M4') expect(machine.greekPosition).toBe(9);
    }
  });

  it('does not mutate the input state', () => {
    const before = m3();
    const snapshot = JSON.stringify(before);
    encodeChar(before, 'A');
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});

describe('M4 equivalence with M3', () => {
  const text = 'THEQUICKBROWNFOXJUMPSOVERTHELAZYDOG';

  function compare(wide: 'B' | 'C', thin: 'B-thin' | 'C-thin', greek: 'Beta' | 'Gamma') {
    const plug = parsePlugboard('AV BS CG DL FU HZ IN KM OW RX');
    if (!plug.ok) throw new Error('bad fixture');
    for (let i = 0; i < 20; i += 1) {
      const left = String.fromCharCode(65 + i);
      const middle = String.fromCharCode(90 - i);
      const right = String.fromCharCode(65 + ((i * 7) % 26));
      const positions: Triple<number> = [
        letterToNumber(left),
        letterToNumber(middle),
        letterToNumber(right),
      ];
      const base = {
        rotors: ['IV', 'II', 'V'] as Triple<MovingRotorId>,
        rings: [3, 11, 24] as Triple<number>,
        positions,
        plugboard: plug.plugboard,
      };
      const three: M3Machine = { ...base, kind: 'M3', reflector: wide };
      const four: M4Machine = {
        ...base,
        kind: 'M4',
        reflector: thin,
        greek,
        greekRing: 0,
        greekPosition: 0,
      };
      const a = encryptText(three, text, 'en');
      const b = encryptText(four, text, 'en');
      expect(b.output).toBe(a.output);
      expect(display(b.machine)).toBe('A' + display(a.machine));
    }
  }

  it('Beta at A with thin UKW-B matches three-rotor UKW-B', () => compare('B', 'B-thin', 'Beta'));
  it('Gamma at A with thin UKW-C matches three-rotor UKW-C', () => compare('C', 'C-thin', 'Gamma'));
});

describe('py-enigma oracle vectors', () => {
  const fixtures = vectors as OracleVector[];
  const m3Fixtures = fixtures.filter((v) => v.kind === 'M3');
  const m4Fixtures = fixtures.filter((v) => v.kind === 'M4');

  it('loads both machine kinds', () => {
    expect(m3Fixtures.length).toBeGreaterThanOrEqual(35);
    expect(m4Fixtures.length).toBeGreaterThanOrEqual(35);
  });

  for (const v of fixtures) {
    it(`${v.name}: encrypts, steps and decrypts like py-enigma`, () => {
      const initial = fromVector(v);
      const encrypted = encryptText(initial, v.plaintext, 'en');
      expect(encrypted.output).toBe(v.ciphertext);
      expect(display(encrypted.machine)).toBe(v.finalDisplay);

      const decrypted = encryptText(initial, v.ciphertext, 'en');
      expect(decrypted.output).toBe(v.plaintext);
      expect(display(decrypted.machine)).toBe(v.finalDisplay);
    });
  }

  it('keeps punctuation and spaces in place while producing the oracle letters', () => {
    const v = m3Fixtures[3];
    if (!v) throw new Error('missing fixture');
    const spaced = v.plaintext.match(/.{1,4}/g)!.join(' ');
    const noisy = `${spaced} 1943!`;
    const result = encryptText(fromVector(v), noisy, 'en');
    const expected = `${v.ciphertext.match(/.{1,4}/g)!.join(' ')} 1943!`;
    expect(result.output).toBe(expected);
    expect(result.letters).toBe(v.plaintext.length);
  });
});

describe('machine properties', () => {
  function randomMachine(seed: number): Machine {
    let state = seed >>> 0;
    const next = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state;
    };
    const moving: MovingRotorId[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    const pick = () => moving.splice(next() % moving.length, 1)[0]!;
    const rotors: Triple<MovingRotorId> = [pick(), pick(), pick()];
    const rings: Triple<number> = [next() % 26, next() % 26, next() % 26];
    const positions: Triple<number> = [next() % 26, next() % 26, next() % 26];

    // Build a random valid plugboard, sometimes using all 13 pairs.
    const alphabet = [...Array(26).keys()];
    for (let i = 25; i > 0; i -= 1) {
      const j = next() % (i + 1);
      [alphabet[i], alphabet[j]] = [alphabet[j]!, alphabet[i]!];
    }
    const pairCount = next() % 14;
    const plugboard = identityPlugboard();
    for (let i = 0; i < pairCount; i += 1) {
      const a = alphabet[2 * i]!;
      const b = alphabet[2 * i + 1]!;
      plugboard[a] = b;
      plugboard[b] = a;
    }

    if (next() % 2 === 0) {
      return {
        kind: 'M3',
        rotors,
        rings,
        positions,
        plugboard,
        reflector: (next() % 2 === 0 ? 'B' : 'C') as 'B' | 'C',
      };
    }
    const thin = (next() % 2 === 0 ? 'B-thin' : 'C-thin') as 'B-thin' | 'C-thin';
    return {
      kind: 'M4',
      rotors,
      rings,
      positions,
      plugboard,
      reflector: thin,
      greek: next() % 2 === 0 ? 'Beta' : 'Gamma',
      greekRing: next() % 26,
      greekPosition: next() % 26,
    };
  }

  it('has involutive wirings, reflectors and no fixed-point reflectors', () => {
    for (const spec of Object.values(ROTORS)) {
      expect([...spec.wiring].sort((a, b) => a - b)).toEqual([...Array(26).keys()]);
      for (let i = 0; i < 26; i += 1) {
        expect(spec.wiring[spec.inverse[i]!]).toBe(i);
      }
    }
    for (const wiring of Object.values(REFLECTORS)) {
      for (let i = 0; i < 26; i += 1) {
        expect(wiring[wiring[i]!]).toBe(i);
        expect(wiring[i]).not.toBe(i);
      }
    }
  });

  it('is an involution for every valid configuration (E(E(x)) === x) and never maps a letter to itself', () => {
    for (let seed = 1; seed <= 150; seed += 1) {
      let machine = randomMachine(seed);
      let other = machine;
      for (let i = 0; i < 40; i += 1) {
        const input = String.fromCharCode(65 + ((seed * 7 + i * 11) % 26));
        const first = encodeChar(machine, input);
        const second = encodeChar(other, first.char);
        expect(second.char).toBe(input);
        expect(first.char).not.toBe(input);
        machine = first.machine;
        other = second.machine;
      }
      expect(machine).toEqual(other);
    }
  });

  it('accepts a full 13-pair plugboard', () => {
    const pairs = 'AB CD EF GH IJ KL MN OP QR ST UV WX YZ';
    const parsed = parsePlugboard(pairs);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const result = encryptText(
      m3({ plugboard: parsed.plugboard, positions: [3, 4, 5] }),
      'ATTACKATDAWN',
      'en',
    );
    const back = encryptText(m3({ plugboard: parsed.plugboard, positions: [3, 4, 5] }), result.output, 'en');
    expect(back.output).toBe('ATTACKATDAWN');
  });

  it('rotates the stepping pattern by the ring setting but keeps window turnover letters', () => {
    const a = rotateLetters(m3({ rings: [0, 0, 0], positions: [0, 4, 0] }), 1);
    const b = rotateLetters(m3({ rings: [1, 1, 1], positions: [0, 4, 0] }), 1);
    expect(a.positions).toEqual([1, 5, 1]);
    expect(b.positions).toEqual([1, 5, 1]);
  });
});
