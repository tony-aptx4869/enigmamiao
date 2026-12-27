import type { PlugboardError } from '../enigma';
import type { Translator } from '../i18n';

export function describePlugboardError(error: PlugboardError, t: Translator): string {
  switch (error.code) {
    case 'invalid-char':
      return t('plugboard.error.invalid', { char: error.char });
    case 'odd':
      return t('plugboard.error.odd');
    case 'same-letter':
      return t('plugboard.error.same', { letter: error.letter });
    case 'duplicate':
      return t('plugboard.error.duplicate', { letter: error.letter });
    case 'too-many':
      return t('plugboard.error.tooMany');
  }
}
