import { encodeChar } from './machine';
import type { Machine, TextLanguage } from './types';

/**
 * Draft the text the way operators had to before feeding the machine.
 * Only A-Z reach the rotors. In German mode the historical digraphs are used:
 * Ä→AE, Ö→OE, Ü→UE, ß/ẞ→SS. Everything else (spaces, punctuation, digits) is
 * passed through unchanged and never steps the rotors.
 */
export function prepareText(text: string, lang: TextLanguage): string {
  const normalized = text.normalize('NFC');
  if (lang === 'en') {
    return normalized.replace(/[a-z]/g, (ch) => ch.toUpperCase());
  }

  let out = '';
  for (const ch of normalized) {
    switch (ch) {
      case 'ä':
      case 'Ä':
        out += 'AE';
        break;
      case 'ö':
      case 'Ö':
        out += 'OE';
        break;
      case 'ü':
      case 'Ü':
        out += 'UE';
        break;
      case 'ß':
      case 'ẞ':
        out += 'SS';
        break;
      default:
        out += /[a-z]/.test(ch) ? ch.toUpperCase() : ch;
    }
  }
  return out;
}

export function countMachineLetters(text: string, lang: TextLanguage): number {
  const prepared = prepareText(text, lang);
  let count = 0;
  for (const ch of prepared) {
    if (ch >= 'A' && ch <= 'Z') count += 1;
  }
  return count;
}

export interface TextResult {
  output: string;
  machine: Machine;
  /** Number of A-Z letters that actually went through the rotors. */
  letters: number;
}

/** Encrypt or decrypt (same operation) a whole text from `machine`. */
export function encryptText(machine: Machine, text: string, lang: TextLanguage): TextResult {
  const prepared = prepareText(text, lang);
  let current = machine;
  let output = '';
  let letters = 0;

  for (const ch of prepared) {
    if (ch >= 'A' && ch <= 'Z') {
      const result = encodeChar(current, ch);
      output += result.char;
      current = result.machine;
      letters += 1;
    } else {
      output += ch;
    }
  }

  return { output, machine: current, letters };
}
