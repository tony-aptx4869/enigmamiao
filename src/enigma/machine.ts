import { REFLECTORS, ROTORS, type RotorSpec } from './data';
import type { EncodedChar, Letter, Machine, MovingRotorId, Triple } from './types';

function forward(spec: RotorSpec, display: Letter, ring: Letter, n: Letter): Letter {
  const shift = (display - ring + 26) % 26;
  return (spec.wiring[(n + shift) % 26] - shift + 26) % 26;
}

function backward(spec: RotorSpec, display: Letter, ring: Letter, n: Letter): Letter {
  const shift = (display - ring + 26) % 26;
  return (spec.inverse[(n + shift) % 26] - shift + 26) % 26;
}

export function isAtNotch(rotor: MovingRotorId, display: Letter): boolean {
  return ROTORS[rotor].notches.includes(display);
}

/**
 * Mechanical stepping before the current flows. Right always steps; the
 * middle steps when the right rotor has reached its notch or when the middle
 * rotor itself sits on its notch (the double-stepping anomaly); the left
 * steps together with a double-stepping middle rotor.
 */
export function step(machine: Machine): Machine {
  const [left, middle, right] = machine.positions;
  const middleAtNotch = isAtNotch(machine.rotors[1], middle);
  const rightAtNotch = isAtNotch(machine.rotors[2], right);

  const next: Triple<Letter> = [
    middleAtNotch ? (left + 1) % 26 : left,
    middleAtNotch || rightAtNotch ? (middle + 1) % 26 : middle,
    (right + 1) % 26,
  ];

  return { ...machine, positions: next };
}

/** Run one letter through the machine *without* stepping. */
function passThrough(machine: Machine, input: Letter): Letter {
  const plug = machine.plugboard;
  let x = plug[input];

  for (let slot = 2; slot >= 0; slot -= 1) {
    x = forward(ROTORS[machine.rotors[slot]], machine.positions[slot], machine.rings[slot], x);
  }
  if (machine.kind === 'M4') {
    x = forward(ROTORS[machine.greek], machine.greekPosition, machine.greekRing, x);
  }

  x = REFLECTORS[machine.reflector][x];

  if (machine.kind === 'M4') {
    x = backward(ROTORS[machine.greek], machine.greekPosition, machine.greekRing, x);
  }
  for (let slot = 0; slot < 3; slot += 1) {
    x = backward(ROTORS[machine.rotors[slot]], machine.positions[slot], machine.rings[slot], x);
  }

  return plug[x];
}

/** Step the rotors, then encode one uppercase A-Z letter. */
export function encodeChar(machine: Machine, char: string): EncodedChar {
  if (char.length !== 1 || char < 'A' || char > 'Z') {
    throw new RangeError(`encodeChar expects a single A-Z letter, got "${char}"`);
  }
  const stepped = step(machine);
  const input = char.charCodeAt(0) - 65;
  return { char: String.fromCharCode(passThrough(stepped, input) + 65), machine: stepped };
}
