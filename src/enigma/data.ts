import type { GreekRotorId, Letter, MovingRotorId, RotorId } from './types';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const MOVING_ROTOR_IDS: readonly MovingRotorId[] = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
];

export const GREEK_ROTOR_IDS: readonly GreekRotorId[] = ['Beta', 'Gamma'];

/**
 * Rotor wirings and turnover notches in operator-window letters.
 * Wiring strings follow the published Enigma I / M3 / M4 tables
 * (Crypto Museum, py-enigma data). Notches sit on the alphabet ring, so a
 * rotor turns its left neighbour when the window shows one of these letters,
 * independently of the ring setting.
 */
const RAW_ROTORS: Record<RotorId, { wiring: string; notches: string }> = {
  I: { wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notches: 'Q' },
  II: { wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notches: 'E' },
  III: { wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notches: 'V' },
  IV: { wiring: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', notches: 'J' },
  V: { wiring: 'VZBRGITYUPSDNHLXAWMJQOFECK', notches: 'Z' },
  VI: { wiring: 'JPGVOUMFYQBENHZRDKASXLICTW', notches: 'ZM' },
  VII: { wiring: 'NZJHGRCXMYSWBOUFAIVLPEKQDT', notches: 'ZM' },
  VIII: { wiring: 'FKQHTLXOCBJSPDZRAMEWNIUYGV', notches: 'ZM' },
  Beta: { wiring: 'LEYJVCNIXWPBQMDRTAKZGFUHOS', notches: '' },
  Gamma: { wiring: 'FSOKANUERHMBTIYCWLQPZXVGJD', notches: '' },
};

export interface RotorSpec {
  id: RotorId;
  wiring: readonly Letter[];
  inverse: readonly Letter[];
  notches: readonly Letter[];
}

function parseWiring(id: RotorId, wiring: string): RotorSpec {
  if (wiring.length !== 26) throw new Error(`Rotor ${id} wiring must have 26 contacts`);
  const forward = [...wiring].map((ch) => ch.charCodeAt(0) - 65);
  const seen = new Set(forward);
  if (seen.size !== 26 || forward.some((n) => n < 0 || n > 25)) {
    throw new Error(`Rotor ${id} wiring is not a permutation of A-Z`);
  }
  const inverse = new Array<Letter>(26);
  forward.forEach((to, from) => {
    inverse[to] = from;
  });
  return { id, wiring: forward, inverse, notches: [] };
}

export const ROTORS: Record<RotorId, RotorSpec> = Object.fromEntries(
  (Object.keys(RAW_ROTORS) as RotorId[]).map((id) => {
    const raw = RAW_ROTORS[id];
    const spec = parseWiring(id, raw.wiring);
    return [
      id,
      {
        ...spec,
        notches: [...raw.notches].map((ch) => ch.charCodeAt(0) - 65),
      },
    ];
  }),
) as unknown as Record<RotorId, RotorSpec>;

const RAW_REFLECTORS = {
  B: 'YRUHQSLDPXNGOKMIEBFZCWVJAT',
  C: 'FVPJIAOYEDRZXWGCTKUQSBNMHL',
  'B-thin': 'ENKQAUYWJICOPBLMDXZVFTHRGS',
  'C-thin': 'RDOBJNTKVEHMLFCWZAXGYIPSUQ',
} as const;

export const REFLECTORS: Record<keyof typeof RAW_REFLECTORS, readonly Letter[]> = Object.fromEntries(
  Object.entries(RAW_REFLECTORS).map(([name, wiring]) => [
    name,
    [...wiring].map((ch) => ch.charCodeAt(0) - 65),
  ]),
) as unknown as Record<keyof typeof RAW_REFLECTORS, readonly Letter[]>;

export const MOVING_ROTOR_SET: ReadonlySet<string> = new Set(MOVING_ROTOR_IDS);
export const GREEK_ROTOR_SET: ReadonlySet<string> = new Set(GREEK_ROTOR_IDS);

export function letterToNumber(ch: string): Letter {
  return ch.charCodeAt(0) - 65;
}

export function numberToLetter(n: Letter): string {
  return String.fromCharCode(((n % 26) + 26) % 26 + 65);
}
