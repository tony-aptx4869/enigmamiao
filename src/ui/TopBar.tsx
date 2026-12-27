import { LOCALE_NAMES, LOCALES, type Locale, type Translator } from '../i18n';
import type { ThemePreference } from '../state/storage';
import { AutoIcon, CatMark, GlobeIcon, MoonIcon, SunIcon } from './icons';

interface Props {
  t: Translator;
  locale: Locale;
  onLocaleChange(locale: Locale): void;
  theme: ThemePreference;
  onThemeChange(theme: ThemePreference): void;
}

const THEME_OPTIONS: readonly { value: ThemePreference; key: 'theme.auto' | 'theme.light' | 'theme.dark'; Icon: typeof SunIcon }[] = [
  { value: 'auto', key: 'theme.auto', Icon: AutoIcon },
  { value: 'light', key: 'theme.light', Icon: SunIcon },
  { value: 'dark', key: 'theme.dark', Icon: MoonIcon },
];

export function TopBar({ t, locale, onLocaleChange, theme, onThemeChange }: Props) {
  return (
    <header className="topbar">
      <a className="brand" href="#top">
        <CatMark className="brand__mark" />
        <span className="brand__text">
          <span className="brand__name">{t('app.name')}</span>
          <span className="brand__sub">ENIGMA · M3 / M4</span>
        </span>
      </a>

      <div className="topbar__controls">
        <label className="lang-picker">
          <GlobeIcon width={16} height={16} />
          <span className="sr-only">{t('controls.language')}</span>
          <select
            value={locale}
            aria-label={t('controls.language')}
            onChange={(event) => onLocaleChange(event.target.value as Locale)}
          >
            {LOCALES.map((code) => (
              <option key={code} value={code}>
                {LOCALE_NAMES[code]}
              </option>
            ))}
          </select>
        </label>

        <div className="segmented theme-switch" role="group" aria-label={t('controls.theme')}>
          {THEME_OPTIONS.map(({ value, key, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              aria-label={t(key)}
              title={t(key)}
              onClick={() => onThemeChange(value)}
            >
              <Icon width={15} height={15} />
              <span className="theme-switch__label">{t(key)}</span>
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
