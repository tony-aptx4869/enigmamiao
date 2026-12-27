import type { Translator } from '../i18n';
import { ClearIcon } from './icons';

interface Props {
  t: Translator;
  text: string;
  pairsCount: number;
  error: string | null;
  onChange(text: string): void;
  onPreset(count: number): void;
}

const PRESETS = [6, 10] as const;

export function PlugboardField({ t, text, pairsCount, error, onChange, onPreset }: Props) {
  return (
    <div className="plugboard">
      <div className="plugboard__head">
        <label className="section-label" htmlFor="plugboard-input">
          {t('plugboard.title')}
        </label>
        <span className="count-chip" data-testid="plugboard-count">
          {t('plugboard.count', { n: pairsCount })}
        </span>
        {text.length > 0 && (
          <button
            type="button"
            className="btn btn--tiny"
            onClick={() => onChange('')}
            aria-label={t('plugboard.clear')}
          >
            <ClearIcon width={13} height={13} />
            <span>{t('plugboard.clear')}</span>
          </button>
        )}
      </div>

      <input
        id="plugboard-input"
        className={`text-input${error ? ' has-error' : ''}`}
        type="text"
        value={text}
        placeholder={t('plugboard.placeholder')}
        maxLength={200}
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby="plugboard-message"
        onChange={(event) => onChange(event.target.value.toUpperCase())}
      />

      <div className="plugboard__presets">
        {PRESETS.map((count) => (
          <button
            key={count}
            type="button"
            className="btn btn--tiny"
            data-testid={`plugboard-preset-${count}`}
            title={t('plugboard.history')}
            onClick={() => onPreset(count)}
          >
            {t(count === 6 ? 'plugboard.preset6' : 'plugboard.preset10')}
          </button>
        ))}
      </div>

      {error ? (
        <p id="plugboard-message" className="field__error" role="alert">
          {error}
        </p>
      ) : (
        <p id="plugboard-message" className="field__hint">
          {t('plugboard.hint')}
        </p>
      )}
      <p className="field__hint plugboard__history">{t('plugboard.history')}</p>
    </div>
  );
}
