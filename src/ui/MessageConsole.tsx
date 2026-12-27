import { useEffect, useRef, useState } from 'react';
import type { TextLanguage } from '../enigma';
import type { Translator } from '../i18n';
import { CheckIcon, ClearIcon, CopyIcon, PawIcon, SwapIcon } from './icons';

interface Props {
  t: Translator;
  textLang: TextLanguage;
  onTextLangChange(lang: TextLanguage): void;
  input: string;
  onInputChange(value: string): void;
  output: string;
  letters: number;
  blockedMessage: string | null;
  onSwap(): void;
  onClearInput(): void;
}

export function MessageConsole({
  t,
  textLang,
  onTextLangChange,
  input,
  onInputChange,
  output,
  letters,
  blockedMessage,
  onSwap,
  onClearInput,
}: Props) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timerRef = useRef<number | null>(null);
  const outputRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setCopyState('idle');
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [output]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  async function handleCopy() {
    if (!output) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(output);
      ok = true;
    } catch {
      ok = false;
    }
    if (!ok) {
      const area = outputRef.current;
      if (area) {
        area.focus();
        area.select();
        try {
          ok = document.execCommand('copy');
        } catch {
          ok = false;
        }
      }
    }
    setCopyState(ok ? 'copied' : 'failed');
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopyState('idle'), 1800);
  }

  function handleClear() {
    onClearInput();
    inputRef.current?.focus();
  }

  const copyLabel = copyState === 'copied' ? t('action.copied') : t('action.copy');

  return (
    <section className="console panel" aria-label={t('console.input')}>
      <div className="console__head">
        <div className="console__lang">
          <span className="section-label" id="text-lang-label">
            {t('console.textLang')}
          </span>
          <div className="segmented" role="group" aria-labelledby="text-lang-label">
            {(['en', 'de'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                aria-pressed={textLang === lang}
                data-testid={`textlang-${lang}`}
                onClick={() => onTextLangChange(lang)}
              >
                {t(lang === 'en' ? 'textLang.en' : 'textLang.de')}
              </button>
            ))}
          </div>
        </div>
        <output className="status-chip" aria-live="polite" data-testid="letter-count">
          {t('status.letters', { n: letters })}
        </output>
      </div>

      <div className="io">
        <div className="io__label-row">
          <label className="io__label" htmlFor="message-input">
            {t('console.input')}
          </label>
        </div>
        <textarea
          ref={inputRef}
          id="message-input"
          className="io__area io__area--input"
          data-testid="message-input"
          value={input}
          rows={4}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          placeholder={t('console.inputPlaceholder')}
          onChange={(event) => onInputChange(event.target.value)}
        />
      </div>

      <div className="io">
        <div className="io__label-row">
          <label className="io__label" htmlFor="message-output">
            {t('console.output')}
          </label>
          <button
            type="button"
            className={`btn btn--tiny${copyState === 'copied' ? ' is-done' : ''}`}
            onClick={handleCopy}
            disabled={!output}
            data-testid="copy-output"
          >
            {copyState === 'copied' ? (
              <CheckIcon width={14} height={14} />
            ) : (
              <CopyIcon width={14} height={14} />
            )}
            <span>{copyLabel}</span>
          </button>
        </div>
        <textarea
          ref={outputRef}
          id="message-output"
          className="io__area io__area--output"
          data-testid="message-output"
          value={output}
          rows={4}
          readOnly
          spellCheck={false}
          aria-label={t('console.output')}
          placeholder={t('console.outputPlaceholder')}
        />
        {copyState === 'failed' && (
          <p className="field__error" role="status">
            {t('action.copyFailed')}
          </p>
        )}
        {blockedMessage && (
          <p className="field__error" data-testid="console-blocked">
            {blockedMessage}
          </p>
        )}
      </div>

      <div className="console__actions">
        <button
          type="button"
          className="btn btn--solid"
          onClick={onSwap}
          disabled={!output}
          title={t('action.swapTitle')}
          data-testid="swap-io"
        >
          <SwapIcon width={15} height={15} />
          <span>{t('action.swap')}</span>
        </button>
        <button
          type="button"
          className="btn"
          onClick={handleClear}
          disabled={!input}
          data-testid="clear-input"
        >
          <ClearIcon width={14} height={14} />
          <span>{t('action.clearInput')}</span>
        </button>
      </div>

      {textLang === 'de' && (
        <p className="notice" data-testid="german-notice">
          <PawIcon className="notice__paw" width={15} height={15} />
          <span>{t('drafting.german')}</span>
        </p>
      )}
    </section>
  );
}
