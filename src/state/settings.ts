import {
  GREEK_ROTOR_IDS,
  GREEK_ROTOR_SET,
  MOVING_ROTOR_IDS,
  MOVING_ROTOR_SET,
  type GreekRotorId,
  type Machine,
  type MovingRotorId,
  type ReflectorId,
  type Triple,
} from '../enigma';

export type MachineKind = 'M3' | 'M4';

export interface Settings {
  kind: MachineKind;
  reflector: ReflectorId;
  rotors: Triple<MovingRotorId>;
  rings: Triple<number>;
  /** Start (window) positions, 0..25. */
  positions: Triple<number>;
  greek: GreekRotorId;
  greekRing: number;
  greekPosition: number;
  /** Raw plugboard pairs, e.g. "AB CD EF". */
  plugboardText: string;
}

export const MODEL_REFLECTORS: Record<MachineKind, readonly ReflectorId[]> = {
  M3: ['B', 'C'],
  M4: ['B-thin', 'C-thin'],
};

export const DEFAULT_SETTINGS: Settings = {
  kind: 'M3',
  reflector: 'B',
  rotors: ['I', 'II', 'III'],
  rings: [0, 0, 0],
  positions: [0, 0, 0],
  greek: 'Beta',
  greekRing: 0,
  greekPosition: 0,
  plugboardText: '',
};

function isLetterIndex(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 25;
}

function isLetterTriple(value: unknown): value is Triple<number> {
  return Array.isArray(value) && value.length === 3 && value.every(isLetterIndex);
}

function isKind(value: unknown): value is MachineKind {
  return value === 'M3' || value === 'M4';
}

function reflectorFor(kind: MachineKind, value: unknown): ReflectorId {
  const allowed = MODEL_REFLECTORS[kind];
  return allowed.includes(value as ReflectorId) ? (value as ReflectorId) : allowed[0]!;
}

function rotorsFor(value: unknown): Triple<MovingRotorId> {
  if (Array.isArray(value) && value.length === 3) {
    const candidate = value as unknown[];
    const ids = candidate.filter(
      (id): id is MovingRotorId => typeof id === 'string' && MOVING_ROTOR_SET.has(id),
    );
    if (ids.length === 3 && new Set(ids).size === 3) {
      return [ids[0]!, ids[1]!, ids[2]!];
    }
  }
  return [...DEFAULT_SETTINGS.rotors];
}

export function switchKind(current: Settings, kind: MachineKind): Settings {
  if (current.kind === kind) return current;
  const wantsC = current.reflector === 'C' || current.reflector === 'C-thin';
  const reflector: ReflectorId = kind === 'M4' ? (wantsC ? 'C-thin' : 'B-thin') : wantsC ? 'C' : 'B';
  return { ...current, kind, reflector };
}

/** Assign a rotor to a slot; if another slot already holds it, swap the two. */
export function setRotor(settings: Settings, slot: 0 | 1 | 2, id: MovingRotorId): Settings {
  if (settings.rotors[slot] === id) return settings;
  const next: Triple<MovingRotorId> = [...settings.rotors];
  const other = next.indexOf(id);
  if (other !== -1) next[other] = next[slot]!;
  next[slot] = id;
  return { ...settings, rotors: next };
}

export function setTripleValue(
  settings: Settings,
  field: 'rings' | 'positions',
  slot: 0 | 1 | 2,
  value: number,
): Settings {
  const next: Triple<number> = [...settings[field]];
  next[slot] = value;
  return { ...settings, [field]: next };
}

/** Build a typed engine state from validated settings and a parsed plugboard. */
export function buildMachine(settings: Settings, plugboard: readonly number[]): Machine {
  const base = {
    rotors: settings.rotors,
    rings: settings.rings,
    positions: settings.positions,
    plugboard,
  };
  if (settings.kind === 'M3') {
    return {
      ...base,
      kind: 'M3',
      reflector: settings.reflector === 'C' ? 'C' : 'B',
    };
  }
  return {
    ...base,
    kind: 'M4',
    reflector: settings.reflector === 'C-thin' ? 'C-thin' : 'B-thin',
    greek: settings.greek,
    greekRing: settings.greekRing,
    greekPosition: settings.greekPosition,
  };
}

/** Validate persisted/unknown data and fill gaps with defaults. */
export function sanitizeSettings(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_SETTINGS };
  const data = raw as Record<string, unknown>;
  const kind = isKind(data.kind) ? data.kind : 'M3';
  const greek = typeof data.greek === 'string' && GREEK_ROTOR_SET.has(data.greek)
    ? (data.greek as GreekRotorId)
    : 'Beta';
  return {
    kind,
    reflector: reflectorFor(kind, data.reflector),
    rotors: rotorsFor(data.rotors),
    rings: isLetterTriple(data.rings) ? [...data.rings] : [...DEFAULT_SETTINGS.rings],
    positions: isLetterTriple(data.positions)
      ? [...data.positions]
      : [...DEFAULT_SETTINGS.positions],
    greek,
    greekRing: isLetterIndex(data.greekRing) ? data.greekRing : 0,
    greekPosition: isLetterIndex(data.greekPosition) ? data.greekPosition : 0,
    plugboardText:
      typeof data.plugboardText === 'string' && data.plugboardText.length <= 200
        ? data.plugboardText
        : '',
  };
}

export { GREEK_ROTOR_IDS, MOVING_ROTOR_IDS };
