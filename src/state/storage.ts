import type { TextLanguage } from '../enigma';
import type { Locale } from '../i18n';
import { isLocale } from '../i18n';
import { DEFAULT_SETTINGS, sanitizeSettings, type Settings } from './settings';

export const STORAGE_KEYS = {
  settings: 'enigma:state',
  ui: 'enigma:ui',
  theme: 'enigma:theme',
  textLang: 'enigma:textLang',
} as const;

export type ThemePreference = 'auto' | 'light' | 'dark';

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private mode, quota); the app still works in memory.
  }
}

export function loadSettings(): Settings {
  const raw = read(STORAGE_KEYS.settings);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  write(STORAGE_KEYS.settings, JSON.stringify(settings));
}

export function loadLocale(): Locale | null {
  const value = read(STORAGE_KEYS.ui);
  return value && isLocale(value) ? value : null;
}

export function saveLocale(locale: Locale): void {
  write(STORAGE_KEYS.ui, locale);
}

export function loadTheme(): ThemePreference {
  const value = read(STORAGE_KEYS.theme);
  return value === 'light' || value === 'dark' || value === 'auto' ? value : 'auto';
}

export function saveTheme(theme: ThemePreference): void {
  write(STORAGE_KEYS.theme, theme);
}

export function loadTextLanguage(): TextLanguage {
  return read(STORAGE_KEYS.textLang) === 'de' ? 'de' : 'en';
}

export function saveTextLanguage(lang: TextLanguage): void {
  write(STORAGE_KEYS.textLang, lang);
}
