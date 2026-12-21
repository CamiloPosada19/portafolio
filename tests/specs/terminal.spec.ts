import { test, expect } from '@playwright/test';
import { terminal } from '../pages/Terminal';

test.describe('Terminal · Aviso del logo', () => {
  test('El aviso desaparece a los cuatro segundos y no vuelve al pasar de Experiencia a Inicio', async ({ page }) => {
    const { hint } = terminal(page);
    await page.clock.install({ time: new Date('2026-01-01T10:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-01T10:01:00Z'));
    await page.goto('./experiencia/');
    await expect(hint).toBeVisible();
    await page.clock.runFor(3999);
    await expect(hint).toBeVisible();
    await page.clock.runFor(1);
    await expect(hint).toBeHidden();
    await page.getByRole('link', { name: '> inicio' }).click();
    await expect(page.getByTestId('home-hero-title')).toBeAttached();
    await expect(hint).toBeHidden();
  });

  test('Recargar la página vuelve a mostrar el aviso automáticamente', async ({ page }) => {
    // El reloj simulado sustituye las entradas de navegación de performance.
    const { hint } = terminal(page);
    await page.goto('./');
    await expect(hint).toBeVisible();
    await page.reload();
    await expect(hint).toBeVisible();
  });

  test('En la vista previa, el aviso sigue visible hasta que se abre la terminal', async ({ page }) => {
    const { hint, logo, input } = terminal(page);
    await page.clock.install();
    await page.goto('./?aviso=terminal');
    await expect(hint).toBeVisible();
    await page.clock.fastForward(10000);
    await expect(hint).toBeVisible();
    await logo.click();
    await expect(input).toBeFocused();
    await expect(hint).toBeHidden();
  });

  test('Pasar el ratón por el logo o enfocarlo con el teclado vuelve a mostrar el aviso', async ({ page, browserName }) => {
    const { hint, logo, input } = terminal(page);
    await page.goto('./');
    await expect(hint).toBeVisible();
    await page.goto('./experiencia/');
    await expect(hint).toBeHidden();
    await logo.hover();
    await expect(hint).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(hint).toBeHidden();
    // En macOS, WebKit usa Opción + Tab para recorrer también los botones.
    await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
    await expect(logo).toBeFocused();
    await expect(hint).toBeVisible();
    await logo.press('Enter');
    await expect(input).toBeFocused();
    await expect(hint).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(hint).toBeHidden();
  });

  test('En una pestaña en segundo plano, el aviso espera hasta que la pestaña sea visible', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    });
    await page.goto('./');
    const { hint } = terminal(page);
    await expect(hint).toBeHidden();
    await page.evaluate(() => {
      Reflect.deleteProperty(document, 'hidden');
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(hint).toBeVisible();
  });
});

test.describe('Terminal · Apertura y cierre', () => {
  test('Enter en el logo abre la terminal y Escape devuelve el foco al logo', async ({ page }) => {
    const { logo, input, dialog, hint } = terminal(page);
    await page.goto('./');
    await logo.press('Enter');
    await expect(input).toBeFocused();
    await expect(hint).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(logo).toBeFocused();
  });

  test('La X y el clic en el fondo cierran la terminal sin salir de Inicio', async ({ page }) => {
    const { open, logo, close, dialog } = terminal(page);
    await open();
    await close.click();
    await expect(dialog).toBeHidden();
    await logo.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(2, 2);
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/portafolio\/$/);
  });

  test('El logo y los atajos ⌘ K y Ctrl K funcionan aunque se bloquee el almacenamiento de sesión', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('Bloqueado'); } });
    });
    const { input, dialog, open, close } = terminal(page);
    await open('./experiencia/');
    await expect(input).toBeFocused();
    await close.click();
    for (const key of ['Meta+k', 'Control+k']) {
      await page.keyboard.press(key);
      await expect(input).toBeFocused();
      await page.keyboard.press(key);
      await expect(dialog).toBeHidden();
    }
  });

  test('El comando exit cierra la terminal y conserva la página de Experiencia', async ({ page }) => {
    const { open, run, dialog } = terminal(page);
    await open('./experiencia/');
    await run('exit');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/experiencia\/?$/);
  });
});

test.describe('Terminal · Móviles y tabletas', () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: 'reduce' } });

  test('Abrir el menú del móvil oculta el aviso del logo', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 750 });
    await page.goto('./');
    await expect(terminal(page).hint).toBeVisible();
    await page.getByRole('button', { name: 'Toggle menu' }).tap();
    await expect(terminal(page).hint).toBeHidden();
  });

  test('En vertical, los siete botones se reparten en dos filas y se pueden deslizar si falta altura', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');
    const { logo, dialog, input, log, shortcuts: buttons } = terminal(page);
    await logo.tap();
    await page.setViewportSize({ width: 390, height: 335 });
    await expect(input).toBeInViewport({ ratio: 1 });
    await expect(log.getByText('Camilo Posada')).toBeInViewport({ ratio: 1 });
    await expect(buttons).toHaveCount(7);
    await expect(buttons.last()).toBeInViewport({ ratio: 1 });
    expect(await buttons.evaluateAll(items =>
      new Set(items.map(item => item.getBoundingClientRect().top)).size
    )).toBe(2);
    expect(await buttons.evaluateAll(items =>
      items.every(item => item.scrollWidth <= item.clientWidth)
    )).toBe(true);
    await page.setViewportSize({ width: 390, height: 300 });
    await expect(input).toBeInViewport({ ratio: 1 });
    await buttons.last().tap();
    await expect(log.getByRole('link', { name: 'QUALITY CHECK' })).toBeVisible();
    await expect(input).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole('button', { name: 'test', exact: true })).toBeInViewport({ ratio: 1 });
  });

  test('En horizontal, el teclado deja visibles la entrada, el cierre y el final de la respuesta', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    const { logo, input, log, close } = terminal(page);
    await page.goto('./');
    await logo.tap();
    await page.setViewportSize({ width: 844, height: 160 });
    await input.fill('help');
    await input.press('Enter');
    await expect(input).toBeInViewport({ ratio: 1 });
    await expect(close).toBeInViewport({ ratio: 1 });
    await expect(log.getByText('exit', { exact: true })).toBeInViewport({ ratio: 1 });
    expect(await log.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  });

  for (const [device, width, height] of [
    ['Móvil vertical', 390, 844],
    ['Móvil horizontal', 844, 390],
    ['Tableta vertical', 768, 1024],
    ['Tableta horizontal', 1024, 768],
  ] as const) {
    test(`${device} (${width} × ${height}) permite abrir y cerrar la terminal sin desbordamiento`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const { logo, hint, input, close, dialog } = terminal(page);
      await page.goto('./');
      const quality = page.getByRole('navigation').getByRole('link', { name: 'QUALITY CHECK' });
      await expect(quality).toBeInViewport({ ratio: 1 });
      await expect(hint).toBeInViewport({ ratio: 1 });
      expect((await logo.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await logo.tap();
      await expect(input).toBeFocused();
      await expect(dialog).toHaveCSS('animation-name', 'none');
      await page.setViewportSize({ width, height: Math.floor(height * 0.55) });
      await expect(input).toBeInViewport({ ratio: 1 });
      await expect(close).toBeInViewport({ ratio: 1 });
      expect((await close.boundingBox())!.width).toBeGreaterThanOrEqual(44);
      expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await close.tap();
      await expect(dialog).toBeHidden();
    });
  }
});
