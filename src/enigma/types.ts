export type Letter = number;

export type MovingRotorId = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII';
export type GreekRotorId = 'Beta' | 'Gamma';
export type RotorId = MovingRotorId | GreekRotorId;

export type ReflectorId = 'B' | 'C' | 'B-thin' | 'C-thin';
export type TextLanguage = 'en' | 'de';

export type Triple<T> = [T, T, T];

export interface MachineBase {
  /** Left, middle, right moving rotors. */
  rotors: Triple<MovingRotorId>;
  rings: Triple<Letter>;
  /** Current window letters, 0..25. */
  positions: Triple<Letter>;
  /** Involution over 0..25, length 26. */
  plugboard: readonly Letter[];
}

export interface M3Machine extends MachineBase {
  kind: 'M3';
  reflector: 'B' | 'C';
}

export interface M4Machine extends MachineBase {
  kind: 'M4';
  reflector: 'B-thin' | 'C-thin';
  greek: GreekRotorId;
  greekRing: Letter;
  greekPosition: Letter;
}

export type Machine = M3Machine | M4Machine;

export interface EncodedChar {
  char: string;
  machine: Machine;
}
