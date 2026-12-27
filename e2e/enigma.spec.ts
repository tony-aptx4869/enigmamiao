import { expect, test } from '@playwright/test';
import { dragCanvas, input, openApp, output, plugboard, STORAGE, waitForOutput, windowTiles } from './helpers';

test.describe('Enigma engine through the UI', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
  });

  test('published check: AAAAA → BDZGO, display advances to AAF, and swap decrypts back', async ({ page }) => {
    await input(page).fill('AAAAA');
    await waitForOutput(page, 'BDZGO');
    await expect(page.getByTestId('letter-count')).toContainText('5');
    await expect.poll(() => windowTiles(page)).toBe('AAF');

    // Decrypt: same machine, same start position (reset start to AAA first, as a real operator would).
    await page.getByTestId('swap-io').click();
    await expect(input(page)).toHaveValue('BDZGO');
    await expect.poll(() => output(page).inputValue()).toBe('AAAAA');
    await page.getByTestId('clear-input').click();
    await expect(input(page)).toHaveValue('');
    await expect(output(page)).toHaveValue('');
  });

  test('ring setting changes the result: rings BBB gives EWTYX', async ({ page }) => {
    for (const slot of [0, 1, 2] as const) {
      await page.getByTestId(`rotor-${slot}-ring`).selectOption('1');
    }
    await input(page).fill('AAAAA');
    await waitForOutput(page, 'EWTYX');
  });

  test('English drafting keeps punctuation, digits and spaces; no letter maps to itself', async ({ page }) => {
    await input(page).fill('Attack at dawn, 05:30!');
    await expect.poll(async () => output(page).inputValue()).toMatch(/^[A-Z]{6} [A-Z]{2} [A-Z]{4}, \d\d:\d\d!$/);
    const cipher = await output(page).inputValue();
    const plainLetters = 'ATTACKATDAWN';
    const cipherLetters = cipher.replace(/[^A-Z]/g, '');
    expect(cipherLetters).toHaveLength(plainLetters.length);
    for (let i = 0; i < plainLetters.length; i += 1) {
      expect(cipherLetters[i], `letter ${i} (${plainLetters[i]})`).not.toBe(plainLetters[i]);
    }
  });

  test('German drafting transliterates Ä Ö Ü ß before encryption and explains that it is lossy', async ({ page }) => {
    await page.getByTestId('textlang-de').click();
    await expect(page.getByTestId('german-notice')).toBeVisible();

    await input(page).fill('ÄÖÜß');
    await expect.poll(async () => (await output(page).inputValue()).length).toBe(8);

    await input(page).fill('Straße');
    await expect(page.getByTestId('letter-count')).toContainText('7');

    // Drafting is lossy: decrypting "STRASSE" can never bring "ß" back.
    await page.getByTestId('swap-io').click();
    await expect.poll(() => output(page).inputValue()).toBe('STRASSE');

    // Lowercase input is equivalent to uppercase input.
    await page.getByTestId('textlang-en').click();
    await page.getByTestId('reset-settings').click();
    await input(page).fill('attack');
    const lower = await output(page).inputValue();
    await page.getByTestId('reset-settings').click();
    await input(page).fill('ATTACK');
    await waitForOutput(page, lower);
  });

  test('plugboard: validation errors block encryption, valid pairs round-trip, presets fill 6 or 10 pairs', async ({ page }) => {
    await input(page).fill('AAAAA');
    await waitForOutput(page, 'BDZGO');

    // Odd number of letters.
    await plugboard(page).fill('ABC');
    await expect(page.locator('#plugboard-message')).toBeVisible();
    await expect(page.getByTestId('console-blocked')).toBeVisible();
    await expect(output(page)).toHaveValue('');

    // Same letter twice in a pair.
    await plugboard(page).fill('AB CC');
    await expect(page.locator('#plugboard-message')).toHaveText(/C/);
    await expect(page.getByTestId('console-blocked')).toBeVisible();

    // A letter used in two pairs.
    await plugboard(page).fill('AB AC');
    await expect(page.locator('#plugboard-message')).toHaveText(/A/);
    await expect(page.getByTestId('console-blocked')).toBeVisible();

    // A valid pair changes the ciphertext and decrypts back to the plaintext.
    await plugboard(page).fill('ab cd');
    await expect(plugboard(page)).toHaveValue('AB CD');
    await expect(page.getByTestId('console-blocked')).toHaveCount(0);
    await expect(page.getByTestId('plugboard-count')).toContainText('2 / 13');
    await expect.poll(async () => output(page).inputValue()).not.toBe('BDZGO');
    const cipher = await output(page).inputValue();
    await page.getByTestId('reset-settings').click();
    await plugboard(page).fill('AB CD');
    await input(page).fill(cipher);
    await expect.poll(() => output(page).inputValue()).toBe('AAAAA');

    // Historical presets: 6 cables (early) and 10 cables (standard).
    await page.getByTestId('reset-settings').click();
    await input(page).fill('HELLOWORLD');
    await page.getByTestId('plugboard-preset-6').click();
    await expect(page.getByTestId('plugboard-count')).toContainText('6 / 13');
    const six = await plugboard(page).inputValue();
    expect(six).toMatch(/^([A-Z]{2} ){5}[A-Z]{2}$/);
    expect(new Set(six.replace(/ /g, '')).size).toBe(12);
    await expect(page.locator('#plugboard-message')).toBeVisible();
    await expect(page.getByTestId('console-blocked')).toHaveCount(0);
    await expect.poll(async () => output(page).inputValue()).toHaveLength(10);

    await page.getByTestId('plugboard-preset-10').click();
    await expect(page.getByTestId('plugboard-count')).toContainText('10 / 13');
    const ten = await plugboard(page).inputValue();
    expect(ten).toMatch(/^([A-Z]{2} ){9}[A-Z]{2}$/);
    expect(new Set(ten.replace(/ /g, '')).size).toBe(20);
    await expect(page.getByTestId('console-blocked')).toHaveCount(0);
    expect(ten).not.toBe(six);

    // The board still accepts the physical maximum of 13 pairs.
    await plugboard(page).fill('AB CD EF GH IJ KL MN OP QR ST UV WX YZ');
    await expect(page.getByTestId('plugboard-count')).toContainText('13 / 13');
    await expect(page.getByTestId('console-blocked')).toHaveCount(0);
  });

  test('M4: adds the Greek wheel, defaults to Beta + B-thin (equivalent to M3 B), and then differs', async ({ page }) => {
    await input(page).fill('AAAAA');
    await waitForOutput(page, 'BDZGO');

    await page.getByTestId('model-M4').click();
    await expect(page.getByTestId('rotor-greek')).toBeVisible();
    await expect.poll(() => windowTiles(page)).toHaveLength(4);
    await expect(page.getByTestId('reflector')).toHaveValue('B-thin');
    const reflectorOptions = await page.getByTestId('reflector').locator('option').allTextContents();
    expect(reflectorOptions).toHaveLength(2);

    // Beta at A with UKW-B thin is the historical equivalent of UKW-B; the rotor display moved meanwhile.
    await page.getByTestId('reset-settings').click();
    await page.getByTestId('model-M4').click();
    await input(page).fill('AAAAA');
    await waitForOutput(page, 'BDZGO');

    // Moving the Greek wheel changes the ciphertext; moving it back restores it.
    await page.getByTestId('rotor-greek-start').selectOption('1'); // B
    await expect.poll(async () => output(page).inputValue()).not.toBe('BDZGO');
    await page.getByTestId('rotor-greek-start').selectOption('0'); // A
    await waitForOutput(page, 'BDZGO');

    // Switching to the thin C reflector together with Gamma matches M3's C reflector.
    await page.getByTestId('reset-settings').click();
    await page.getByTestId('model-M3').click();
    await page.getByTestId('reflector').selectOption('C');
    await input(page).fill('AAAAA');
    await expect.poll(async () => output(page).inputValue()).not.toBe('BDZGO');
    const m3c = await output(page).inputValue();

    await page.getByTestId('reset-settings').click();
    await page.getByTestId('model-M4').click();
    await page.getByTestId('rotor-greek-rotor').selectOption('Gamma');
    await page.getByTestId('reflector').selectOption('C-thin');
    await input(page).fill('AAAAA');
    await waitForOutput(page, m3c);
  });

  test('rotor order, ring and start selects drive the ciphertext; reset restores defaults', async ({ page }) => {
    await input(page).fill('AAAAA');
    await waitForOutput(page, 'BDZGO');

    await page.getByTestId('rotor-0-rotor').selectOption('IV');
    await expect(page.getByTestId('rotor-0-rotor')).toHaveValue('IV');
    await expect.poll(async () => output(page).inputValue()).not.toBe('BDZGO');
    const withIV = await output(page).inputValue();

    // Choosing a rotor already in use swaps the two rotors instead of duplicating one.
    await page.getByTestId('rotor-2-rotor').selectOption('IV');
    await expect(page.getByTestId('rotor-0-rotor')).toHaveValue('III');
    await expect(page.getByTestId('rotor-2-rotor')).toHaveValue('IV');

    await page.getByTestId('reset-settings').click();
    await expect(page.getByTestId('rotor-0-rotor')).toHaveValue('I');
    await expect(page.getByTestId('rotor-1-rotor')).toHaveValue('II');
    await expect(page.getByTestId('rotor-2-rotor')).toHaveValue('III');
    await waitForOutput(page, 'BDZGO');
    expect(withIV).not.toBe('BDZGO');

    // Start position: stepping starts from the chosen letter.
    await page.getByTestId('rotor-2-start').selectOption('1'); // AAB
    await expect.poll(() => output(page).inputValue()).not.toBe('BDZGO');
    await expect.poll(() => windowTiles(page)).toBe('AAG');
  });

  test('settings, theme, UI language and text language persist across reloads; the message does not', async ({ page }) => {
    await page.getByTestId('model-M4').click();
    await page.getByTestId('rotor-0-start').selectOption('7'); // H
    await plugboard(page).fill('AB CD');
    await page.getByTestId('textlang-de').click();
    await page.getByRole('button', { name: 'Dark' }).click();
    await page.locator('select').first().selectOption('de');
    await input(page).fill('GEHEIM');

    const before = await output(page).inputValue();
    expect(before.length).toBeGreaterThan(0);

    await page.reload();
    await expect(page.getByTestId('machine-canvas')).toHaveClass(/is-ready/, { timeout: 30_000 });

    await expect(page.getByTestId('model-M4')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('rotor-0-start')).toHaveValue('7');
    await expect(plugboard(page)).toHaveValue('AB CD');
    await expect(page.getByTestId('textlang-de')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(input(page)).toHaveValue('');
    await expect.poll(() => windowTiles(page)).toHaveLength(4);

    const stored = await page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? 'null'), STORAGE.settings);
    expect(stored).toMatchObject({ kind: 'M4', plugboardText: 'AB CD', positions: [7, 0, 0] });
  });

  test('English and German messages both round-trip through the same machine settings', async ({ page }) => {
    for (const [lang, message] of [
      ['en', 'THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG'],
      ['de', 'Falsches Üben von Xylophonquadraten quält jeden größeren Zwerg'],
    ] as const) {
      await page.getByTestId('reset-settings').click();
      await page.getByTestId(`textlang-${lang}`).click();
      await input(page).fill(message);
      const cipher = await output(page).inputValue();
      expect(cipher.length).toBeGreaterThan(20);
      expect(cipher).not.toContain('Ä');

      await page.getByTestId('reset-settings').click();
      await input(page).fill(cipher);
      const back = await output(page).inputValue();
      expect(back).not.toMatch(/[äöüß]/i);
      expect(back).toMatch(/^[A-Z ]+$/);
      if (lang === 'en') expect(back).toBe(message);
      if (lang === 'de') expect(back).toBe('FALSCHES UEBEN VON XYLOPHONQUADRATEN QUAELT JEDEN GROESSEREN ZWERG');
    }
  });
});

test.describe('3D viewer interactions', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await expect(page.locator('[data-testid="machine-canvas-el"]')).toBeVisible();
  });

  test('dragging rotates the machine within limits and "Reset view" restores the exact home frame', async ({ page }) => {
    const canvas = page.locator('[data-testid="machine-canvas-el"]');
    await page.mouse.move(4, 4);
    await expect.poll(async () => (await canvas.boundingBox())?.width ?? 0).toBeGreaterThan(100);
    await page.waitForTimeout(500);

    const home = await canvas.screenshot();
    // Wheel zoom in, then drag: the frame must change.
    const box = (await canvas.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -600);
    await page.waitForTimeout(900);
    const zoomed = await canvas.screenshot();
    expect(Buffer.compare(home, zoomed)).not.toBe(0);

    await dragCanvas(canvas, 240, 60);
    await page.mouse.move(4, 4);
    await page.waitForTimeout(1200);
    const dragged = await canvas.screenshot();
    expect(Buffer.compare(zoomed, dragged)).not.toBe(0);

    await page.locator('.viewer__reset').click();
    await page.mouse.move(4, 4);
    await expect.poll(async () => Buffer.compare(home, await canvas.screenshot()), { timeout: 8_000 }).toBe(0);

    // Rotor windows on the model stay in sync with the tiles after pressing keys.
    await input(page).fill('AAAAA');
    await waitForOutput(page, 'BDZGO');
    await expect.poll(() => windowTiles(page)).toBe('AAF');
    await page.waitForTimeout(900);
    const afterKeys = await canvas.screenshot();
    expect(Buffer.compare(home, afterKeys)).not.toBe(0);

    // Reset view puts the camera back even after the rotors moved.
    await page.locator('.viewer__reset').click();
    await page.mouse.move(4, 4);
    await expect.poll(async () => Buffer.compare(afterKeys, await canvas.screenshot()), { timeout: 8_000 }).toBe(0);
  });

  test('M4 shows four rotor windows and switching models keeps the viewer alive', async ({ page }) => {
    await page.getByTestId('model-M4').click();
    await expect.poll(() => windowTiles(page)).toHaveLength(4);
    await page.waitForTimeout(700);
    await page.getByTestId('model-M3').click();
    await expect.poll(() => windowTiles(page)).toHaveLength(3);
    await expect(page.getByTestId('machine-canvas')).toHaveClass(/is-ready/);
    await expect(page.locator('.viewer__fallback')).toHaveCount(0);
  });
});

test.describe('Reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('rotors snap instead of easing and rotation still works without animation', async ({ page }) => {
    await openApp(page);
    const canvas = page.locator('[data-testid="machine-canvas-el"]');
    await page.mouse.move(4, 4);
    await page.waitForTimeout(400);

    await input(page).fill('AAAAA');
    await waitForOutput(page, 'BDZGO');
    await expect.poll(() => windowTiles(page)).toBe('AAF');
    await page.waitForTimeout(300);
    const home = await canvas.screenshot();

    await dragCanvas(canvas, 180, 30);
    await page.mouse.move(4, 4);
    await expect.poll(async () => Buffer.compare(home, await canvas.screenshot()), { timeout: 5_000 }).not.toBe(0);

    await page.locator('.viewer__reset').click();
    await page.mouse.move(4, 4);
    await expect.poll(async () => Buffer.compare(home, await canvas.screenshot()), { timeout: 5_000 }).toBe(0);
  });
});

test.describe('WebGL unavailable', () => {
  test('falls back to a static illustration while the cipher keeps working', async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function patched(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (/webgl/i.test(type)) return null;
        return (original as (...a: unknown[]) => unknown).call(this, type, ...args);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    await page.goto('/');
    await expect(page.locator('.viewer__fallback')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.viewer__loading')).toHaveCount(0);

    await input(page).fill('AAAAA');
    await waitForOutput(page, 'BDZGO');
    await expect.poll(() => windowTiles(page)).toBe('AAF');
  });
});
