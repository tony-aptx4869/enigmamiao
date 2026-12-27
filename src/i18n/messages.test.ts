import { describe, expect, it } from 'vitest';
import { LOCALES, LOCALE_NAMES, detectLocale, translate } from './index';
import { MESSAGES, type Locale } from './messages';

const keysOf = (locale: Locale) => Object.keys(MESSAGES[locale]).sort();

describe('i18n messages', () => {
  it('ships exactly the six required locales', () => {
    expect([...LOCALES]).toEqual(['en', 'de', 'zh-Hans', 'zh-Hant', 'ja', 'ko']);
  });

  it('names the Chinese languages as requested', () => {
    expect(LOCALE_NAMES['zh-Hans']).toBe('汉语');
    expect(LOCALE_NAMES['zh-Hant']).toBe('正體漢語');
  });

  it('every locale has the same keys as English', () => {
    const base = keysOf('en');
    for (const locale of LOCALES) {
      expect(keysOf(locale), locale).toEqual(base);
    }
  });

  it('no translation is empty', () => {
    for (const locale of LOCALES) {
      for (const [key, value] of Object.entries(MESSAGES[locale])) {
        expect(value.trim().length, `${locale}:${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the same {placeholders} in every locale', () => {
    const vars = (text: string) => (text.match(/\{[a-z]+\}/g) ?? []).sort();
    for (const key of keysOf('en') as (keyof typeof MESSAGES.en)[]) {
      const expected = vars(MESSAGES.en[key]);
      for (const locale of LOCALES) {
        expect(vars(MESSAGES[locale][key]), `${locale}:${key}`).toEqual(expected);
      }
    }
  });

  it('detects browser languages', () => {
    expect(detectLocale(['zh-CN'])).toBe('zh-Hans');
    expect(detectLocale(['zh-TW'])).toBe('zh-Hant');
    expect(detectLocale(['zh-Hant-HK'])).toBe('zh-Hant');
    expect(detectLocale(['de-AT', 'en'])).toBe('de');
    expect(detectLocale(['ja-JP'])).toBe('ja');
    expect(detectLocale(['ko-KR'])).toBe('ko');
    expect(detectLocale(['en-GB'])).toBe('en');
    expect(detectLocale(['fr-FR', 'de-DE'])).toBe('de');
    expect(detectLocale(['fr-FR'])).toBe('en');
  });

  it('interpolates variables', () => {
    expect(translate('en', 'plugboard.count', { n: 3 })).toContain('3');
  });
});
