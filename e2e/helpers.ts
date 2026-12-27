import { expect, type Locator, type Page } from '@playwright/test';

export const STORAGE = {
  settings: 'enigma:state',
  ui: 'enigma:ui',
  theme: 'enigma:theme',
  textLang: 'enigma:textLang',
} as const;

/** Open the app with a known UI locale/theme and wait until the 3D scene is alive. */
export async function openApp(page: Page, locale = 'en', theme: 'auto' | 'light' | 'dark' = 'light'): Promise<void> {
  await page.addInitScript(
    ({ locale: l, theme: t }) => {
      try {
        if (!window.localStorage.getItem('enigma:ui')) window.localStorage.setItem('enigma:ui', l);
        if (!window.localStorage.getItem('enigma:theme')) window.localStorage.setItem('enigma:theme', t);
      } catch {
        /* storage blocked: the app still runs with defaults */
      }
    },
    { locale, theme },
  );
  await page.goto('/');
  await expect(page.getByTestId('machine-canvas')).toHaveClass(/is-ready/, { timeout: 30_000 });
}

/** Letters currently shown in the viewer's window tiles (3 for M3, 4 for M4). */
export async function windowTiles(page: Page): Promise<string> {
  return (await page.locator('.window-tile').allTextContents()).join('');
}

export const input = (page: Page) => page.getByTestId('message-input');
export const output = (page: Page) => page.getByTestId('message-output');
export const plugboard = (page: Page) => page.locator('#plugboard-input');

export async function waitForOutput(page: Page, expected: string): Promise<void> {
  await expect
    .poll(async () => output(page).inputValue(), { message: `output should become ${expected}` })
    .toBe(expected);
}

export async function dragCanvas(canvas: Locator, dx: number, dy: number): Promise<void> {
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas has no layout box');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await canvas.page().mouse.move(x, y);
  await canvas.page().mouse.down();
  await canvas.page().mouse.move(x + dx, y + dy, { steps: 14 });
  await canvas.page().mouse.up();
}
