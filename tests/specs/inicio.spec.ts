import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { terminal } from '../pages/Terminal';

test.describe('Inicio', () => {
  let home: HomePage;

  test.beforeEach(async ({ page }) => {
    home = new HomePage(page);
    await home.navigate();
  });

  test('La presentación muestra el nombre, el perfil profesional y el retrato de Camilo', async () => {
    await test.step('Comprobar el saludo y el puesto de QA Automation Engineer', async () => {
      await expect(home.heroTitle).toBeVisible();
      await expect(home.heroTitle).toHaveAccessibleName(/Hola, soy Camilo/);
      await expect(home.heroSubtitle).toHaveText('QA Automation Engineer');
      await expect(home.heroSubtitle).toHaveCSS('opacity', '1');
    });

    await test.step('Comprobar que el navegador ha cargado la foto de perfil', async () => {
      const portrait = home.heroPhoto.getByRole('img', { name: 'Retrato de Camilo' });
      await expect(portrait).toBeVisible();
      await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    });
  });

  test('safe on detiene el cursor y termina el escaneo de la foto', async ({ page }) => {
    const { logo, run, lastResponse } = terminal(page);
    await test.step('Comprobar que el cursor parpadea antes de activar el modo seguro', async () => {
      await expect.poll(() => home.isCursorBlinking()).toBe(true);
    });

    await test.step('Activar el modo seguro y comprobar que las animaciones se detienen', async () => {
      await logo.click();
      await run('safe on');
      await expect(lastResponse).toContainText('Modo seguro activado');
      await expect.poll(() => home.isCursorBlinking()).toBe(false);
      await expect(home.heroPhoto).toHaveClass(/\bscan-done\b/);
    });
  });

  test('safe on durante la presentación completa el saludo sin duplicar letras ni reiniciar el escaneo', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-01-01T10:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-01T10:01:00Z'));
    await page.reload();
    const { logo, run } = terminal(page);
    await logo.click();
    await run('safe on');
    await page.clock.runFor(3500);
    await expect(home.heroTitle.locator('#typewriter')).toHaveText('Hola, soy Camilo');
    await expect(home.heroPhoto).not.toHaveClass(/scanning/);
  });

  test('El modo seguro se mantiene al recargar hasta que se ejecuta safe off', async ({ page }) => {
    const { logo, run, lastResponse } = terminal(page);
    await logo.click();
    await run('safe on');
    await page.reload();
    await expect.poll(() => home.isCursorBlinking()).toBe(false);
    await logo.click();
    await run('safe off');
    await expect(lastResponse).toContainText('Modo seguro desactivado');
    await expect.poll(() => home.isCursorBlinking()).toBe(true);
    await page.reload();
    await expect.poll(() => home.isCursorBlinking()).toBe(true);
  });

  test('La tarjeta de Playwright muestra su barra de progreso y el porcentaje de dominio', async () => {
    await home.stackPanel.scrollIntoViewIfNeeded();
    const card = home.skillCards.filter({ has: home.page.getByRole('heading', { name: 'Playwright' }) });
    await expect(card).toBeVisible();
    await expect(card.getByTestId('home-skill-pct')).toHaveText('99%');
    await expect(card.getByTestId('home-skill-bar')).toBeVisible();
  });
});
