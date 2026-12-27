import { useEffect, useMemo, useState } from 'react';
import {
  encryptText,
  identityPlugboard,
  numberToLetter,
  parsePlugboard,
  prepareText,
  randomPlugboardPairs,
  type GreekRotorId,
  type MovingRotorId,
  type ReflectorId,
  type TextLanguage,
} from './enigma';
import { browserLocale, createTranslator, type Locale } from './i18n';
import {
  buildMachine,
  DEFAULT_SETTINGS,
  MODEL_REFLECTORS,
  setRotor,
  setTripleValue,
  switchKind,
  type MachineKind,
  type Settings,
} from './state/settings';
import {
  loadLocale,
  loadSettings,
  loadTextLanguage,
  loadTheme,
  saveLocale,
  saveSettings,
  saveTextLanguage,
  saveTheme,
  type ThemePreference,
} from './state/storage';
import { MachineViewer } from './ui/MachineViewer';
import { MessageConsole } from './ui/MessageConsole';
import { PlugboardField } from './ui/PlugboardField';
import { describePlugboardError } from './ui/plugboardError';
import { RotorBay } from './ui/RotorBay';
import { TopBar } from './ui/TopBar';
import { LockIcon, RotateIcon } from './ui/icons';
import type { SceneHighlights, SceneMachineView } from './three/contract';

const IDENTITY_PLUG = identityPlugboard();

function reflectorLabel(id: ReflectorId, thinLabel: string): string {
  const base = id.startsWith('B') ? 'UKW-B' : 'UKW-C';
  return id.endsWith('thin') ? `${base} (${thinLabel})` : base;
}

function lastMachineLetter(text: string): string | null {
  for (let i = text.length - 1; i >= 0; i -= 1) {
    const ch = text[i]!;
    if (ch >= 'A' && ch <= 'Z') return ch;
  }
  return null;
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [locale, setLocale] = useState<Locale>(() => loadLocale() ?? browserLocale());
  const [theme, setTheme] = useState<ThemePreference>(() => loadTheme());
  const [textLang, setTextLang] = useState<TextLanguage>(() => loadTextLanguage());
  const [input, setInput] = useState('');
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window === 'undefined' ? false : window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  const t = useMemo(() => createTranslator(locale), [locale]);

  // Locale side effects: html lang, title, persistence.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = `${t('app.name')} · Enigma M3 / M4`;
    saveLocale(locale);
  }, [locale, t]);

  // Theme: follow the system live while on auto; persist the preference.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme = theme === 'auto' ? (systemDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolvedTheme === 'dark' ? '#11130f' : '#efe7d8');
    saveTheme(theme);
  }, [theme, resolvedTheme]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveTextLanguage(textLang);
  }, [textLang]);

  const parsedPlug = useMemo(() => parsePlugboard(settings.plugboardText), [settings.plugboardText]);
  const plugboardError = parsedPlug.ok ? null : parsedPlug.error;
  const plugboardErrorText = plugboardError ? describePlugboardError(plugboardError, t) : null;

  const machine = useMemo(
    () => buildMachine(settings, parsedPlug.ok ? parsedPlug.plugboard : IDENTITY_PLUG),
    [settings, parsedPlug],
  );

  const result = useMemo(
    () => (parsedPlug.ok ? encryptText(machine, input, textLang) : null),
    [machine, input, textLang, parsedPlug.ok],
  );

  const preparedInput = useMemo(() => prepareText(input, textLang), [input, textLang]);
  const inputLetter = useMemo(() => lastMachineLetter(preparedInput), [preparedInput]);
  const outputLetter = result ? lastMachineLetter(result.output) : null;

  const view = useMemo<SceneMachineView>(() => {
    const finalMachine = result?.machine ?? machine;
    const positions = finalMachine.positions;
    return {
      kind: settings.kind,
      positions: [positions[0], positions[1], positions[2]],
      greekPosition: settings.greekPosition,
    };
  }, [result, machine, settings.kind, settings.greekPosition]);

  const highlights = useMemo<SceneHighlights>(
    () => ({ input: inputLetter, output: outputLetter }),
    [inputLetter, outputLetter],
  );

  const plugboardPairs = useMemo(
    () => (parsedPlug.ok ? parsedPlug.pairs : []),
    [parsedPlug],
  );

  const windowLetters = useMemo(() => {
    const letters =
      settings.kind === 'M4'
        ? [view.greekPosition, ...view.positions]
        : [...view.positions];
    return letters.map(numberToLetter).join(' ');
  }, [settings.kind, view]);

  const handleKind = (kind: MachineKind) => setSettings((current) => switchKind(current, kind));

  const handleReset = () => setSettings({ ...DEFAULT_SETTINGS });

  const handleRotor = (slot: 0 | 1 | 2, id: MovingRotorId) =>
    setSettings((current) => setRotor(current, slot, id));

  const handleRing = (slot: 0 | 1 | 2, value: number) =>
    setSettings((current) => setTripleValue(current, 'rings', slot, value));

  const handleStart = (slot: 0 | 1 | 2, value: number) =>
    setSettings((current) => setTripleValue(current, 'positions', slot, value));

  const handleGreek = (patch: { greek?: GreekRotorId; greekRing?: number; greekPosition?: number }) =>
    setSettings((current) => ({
      ...current,
      greek: patch.greek ?? current.greek,
      greekRing: patch.greekRing ?? current.greekRing,
      greekPosition: patch.greekPosition ?? current.greekPosition,
    }));

  const letters = result?.letters ?? 0;
  const output = result?.output ?? '';

  const handleSwap = () => {
    if (!result) return;
    setInput(result.output);
  };

  return (
    <div className="app" id="top">
      <TopBar
        t={t}
        locale={locale}
        onLocaleChange={setLocale}
        theme={theme}
        onThemeChange={setTheme}
      />

      <section className="hero">
        <h1 className="hero__title">{t('hero.title')}</h1>
        <p className="hero__body">{t('hero.body')}</p>
      </section>

      <main className="workspace">
        <MachineViewer
          t={t}
          view={view}
          highlights={highlights}
          plugboard={plugboardPairs}
          modelLabel={t(settings.kind === 'M3' ? 'model.m3' : 'model.m4')}
          modelHint={t(settings.kind === 'M3' ? 'model.m3hint' : 'model.m4hint')}
          windowLetters={windowLetters}
        />

        <MessageConsole
          t={t}
          textLang={textLang}
          onTextLangChange={setTextLang}
          input={input}
          onInputChange={setInput}
          output={output}
          letters={letters}
          blockedMessage={plugboardErrorText}
          onSwap={handleSwap}
          onClearInput={() => setInput('')}
        />
      </main>

      <section className="settings panel" aria-labelledby="settings-title">
        <header className="settings__head">
          <h2 className="settings__title" id="settings-title">
            {t('settings.title')}
          </h2>
          <button type="button" className="btn btn--tiny" onClick={handleReset} data-testid="reset-settings">
            <RotateIcon width={14} height={14} />
            <span>{t('settings.reset')}</span>
          </button>
        </header>

        <div className="settings__grid">
          <div className="settings__main">
            <div className="settings__row">
              <div className="field">
                <span className="field__label" id="model-label">
                  {t('settings.model')}
                </span>
                <div className="model-switch" role="group" aria-labelledby="model-label">
                  {(['M3', 'M4'] as const).map((kind) => {
                    const rotorCount = kind === 'M4' ? 4 : 3;
                    return (
                      <button
                        key={kind}
                        type="button"
                        className="model-option"
                        aria-pressed={settings.kind === kind}
                        data-testid={`model-${kind}`}
                        onClick={() => handleKind(kind)}
                      >
                        <span className="model-option__dots" aria-hidden="true">
                          {Array.from({ length: rotorCount }, (_, index) => (
                            <span key={index} />
                          ))}
                        </span>
                        <span className="model-option__text">
                          <span className="model-option__name">
                            {t(kind === 'M3' ? 'model.m3' : 'model.m4')}
                          </span>
                          <span className="model-option__hint">
                            {t(kind === 'M3' ? 'model.m3hint' : 'model.m4hint')}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="field settings__reflector">
                <span className="field__label">{t('settings.reflector')}</span>
                <span className="select-wrap">
                  <select
                    value={settings.reflector}
                    data-testid="reflector"
                    onChange={(event) =>
                      setSettings((current) => ({
                        ...current,
                        reflector: event.target.value as ReflectorId,
                      }))
                    }
                  >
                    {MODEL_REFLECTORS[settings.kind].map((id) => (
                      <option key={id} value={id}>
                        {reflectorLabel(id, t('settings.thin'))}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
            </div>

            <RotorBay
              t={t}
              settings={settings}
              onRotorChange={handleRotor}
              onRingChange={handleRing}
              onStartChange={handleStart}
              onGreekChange={handleGreek}
            />
          </div>

          <div className="settings__side">
            <PlugboardField
              t={t}
              text={settings.plugboardText}
              pairsCount={parsedPlug.ok ? parsedPlug.pairs.length : 0}
              error={plugboardErrorText}
              onChange={(plugboardText) =>
                setSettings((current) => ({ ...current, plugboardText }))
              }
              onPreset={(count) =>
                setSettings((current) => ({ ...current, plugboardText: randomPlugboardPairs(count) }))
              }
            />
          </div>
        </div>
      </section>

      <footer className="footer">
        <p className="footer__privacy">
          <LockIcon width={14} height={14} />
          <span>{t('footer.privacy')}</span>
        </p>
        <p className="footer__meta">
          <a href="https://github.com/tony-aptx4869" target="_blank" rel="noreferrer noopener">
            {t('footer.author')}
          </a>
          <span aria-hidden="true">·</span>
          <span>{t('footer.license')}</span>
        </p>
      </footer>
    </div>
  );
}
