import { expect, test, type Page } from '@playwright/test';
import { input, openApp, output, waitForOutput } from './helpers';

const APP_NAME: Record<string, string> = {
  en: 'Enigma Meow',
  de: 'Enigma Meow',
  'zh-Hans': '恩格玛喵',
  'zh-Hant': '恩格瑪喵',
  ja: 'エニグマ・ミャオ',
  ko: '에니그마 냐옹',
};

const localeSelect = (page: Page) => page.locator('.topbar select').first();

async function noHorizontalOverflow(page: Page): Promise<{ scrollWidth: number; innerWidth: number }> {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
}

test.describe('Interface languages', () => {
  test('offers exactly six named languages: 汉语 and 正體漢語 included', async ({ page }) => {
    await openApp(page);
    const options = await localeSelect(page).locator('option').evaluateAll((els) =>
      els.map((el) => [(el as HTMLOptionElement).value, el.textContent]),
    );
    expect(options).toEqual([
      ['en', 'English'],
      ['de', 'Deutsch'],
      ['zh-Hans', '汉语'],
      ['zh-Hant', '正體漢語'],
      ['ja', '日本語'],
      ['ko', '한국어'],
    ]);
  });

  test('switching language updates html lang, title, heading and localized controls', async ({ page }) => {
    await openApp(page);
    const headings = new Set<string>();
    for (const [code, name] of Object.entries(APP_NAME)) {
      await localeSelect(page).selectOption(code);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      await expect(page).toHaveTitle(`${name} · Enigma M3 / M4`);
      const h1 = (await page.locator('h1').textContent()) ?? '';
      expect(h1.length, code).toBeGreaterThan(8);
      headings.add(h1);
      const title = (await page.title()).slice(0, name.length);
      expect(title).toBe(name);
      const { scrollWidth, innerWidth } = await noHorizontalOverflow(page);
      expect(scrollWidth, code).toBeLessThanOrEqual(innerWidth);
    }
    expect(headings.size).toBe(6);
  });

  test('the chosen language survives a reload', async ({ page }) => {
    await openApp(page);
    await localeSelect(page).selectOption('zh-Hant');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');
    await expect(localeSelect(page)).toHaveValue('zh-Hant');
  });

  test('message language buttons are localized', async ({ page }) => {
    await openApp(page, 'zh-Hans');
    await expect(page.getByTestId('textlang-en')).toHaveText('英文');
    await expect(page.getByTestId('textlang-de')).toHaveText('德文');
    await localeSelect(page).selectOption('zh-Hant');
    await expect(page.getByTestId('textlang-en')).toHaveText('英文');
    await expect(page.getByTestId('textlang-de')).toHaveText('德文');
    await localeSelect(page).selectOption('ja');
    await expect(page.getByTestId('textlang-en')).toHaveText('英語');
    await expect(page.getByTestId('textlang-de')).toHaveText('ドイツ語');
    await localeSelect(page).selectOption('ko');
    await expect(page.getByTestId('textlang-en')).toHaveText('영어');
    await expect(page.getByTestId('textlang-de')).toHaveText('독일어');
  });

  test('the German interface keeps the page free of horizontal overflow at 390px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page, 'de');
    for (const code of Object.keys(APP_NAME)) {
      await localeSelect(page).selectOption(code);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      const { scrollWidth, innerWidth } = await noHorizontalOverflow(page);
      expect(scrollWidth, code).toBeLessThanOrEqual(innerWidth);
    }
  });
});

test.describe('Theme', () => {
  test.use({ colorScheme: 'dark' });

  test('System follows prefers-color-scheme live; Light and Dark override it and persist', async ({ page }) => {
    await openApp(page, 'en', 'auto');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');

    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('button', { name: 'Light' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'light');

    await page.getByRole('button', { name: 'Dark' }).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'System' }).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'light');

    await page.getByRole('button', { name: 'Dark' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
  });
});

const VIEWPORTS = [
  { name: 'small phone 320x640', width: 320, height: 640, mobile: true },
  { name: 'phone 360x740', width: 360, height: 740, mobile: true },
  { name: 'phone 390x844', width: 390, height: 844, mobile: true },
  { name: 'phone landscape 844x390', width: 844, height: 390, mobile: true },
  { name: 'tablet 768x1024', width: 768, height: 1024, mobile: false },
  { name: 'tablet landscape 1024x768', width: 1024, height: 768, mobile: false },
  { name: 'laptop 1280x800', width: 1280, height: 800, mobile: false },
  { name: 'desktop 1440x900', width: 1440, height: 900, mobile: false },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`Responsive: ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.mobile, isMobile: vp.mobile });

    test('no horizontal overflow, 3D stage visible, all controls reachable', async ({ page }) => {
      await openApp(page, 'en');
      await expect(page.locator('[data-testid="machine-canvas-el"]')).toBeVisible();
      const metrics = await page.evaluate(() => {
        const canvas = document.querySelector('[data-testid="machine-canvas-el"]') as HTMLCanvasElement | null;
        const stage = document.querySelector('.viewer__stage') as HTMLElement | null;
        const canvasBox = canvas?.getBoundingClientRect();
        const stageBox = stage?.getBoundingClientRect();
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          canvasW: Math.round(canvasBox?.width ?? 0),
          canvasH: Math.round(canvasBox?.height ?? 0),
          stageH: Math.round(stageBox?.height ?? 0),
          stageW: Math.round(stageBox?.width ?? 0),
        };
      });
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
      expect(metrics.canvasW).toBeGreaterThanOrEqual(260);
      expect(metrics.canvasH).toBeGreaterThanOrEqual(300);
      expect(metrics.stageW).toBeLessThanOrEqual(metrics.innerWidth);

      for (const id of ['message-input', 'message-output', 'model-M3', 'model-M4', 'reflector', 'reset-settings']) {
        await expect(page.getByTestId(id)).toBeVisible();
      }
      await expect(page.locator('#plugboard-input')).toBeVisible();
      for (const slot of [0, 1, 2]) {
        await expect(page.getByTestId(`rotor-${slot}-rotor`)).toBeVisible();
        await expect(page.getByTestId(`rotor-${slot}-ring`)).toBeVisible();
        await expect(page.getByTestId(`rotor-${slot}-start`)).toBeVisible();
      }

      // The machine works at every size.
      await input(page).fill('AAAAA');
      await waitForOutput(page, 'BDZGO');
      await expect(output(page)).toHaveValue('BDZGO');
    });
  });
}
