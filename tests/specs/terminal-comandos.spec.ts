import { test, expect } from '@playwright/test';
import { terminal } from '../pages/Terminal';

test.beforeEach(async ({ page }) => {
  await terminal(page).open();
});

test.describe('Terminal · Comandos', () => {
  test('help enumera los comandos, incluidas las dos opciones del modo seguro', async ({ page }) => {
    const { run, lastResponse } = terminal(page);
    await run('help');
    await expect(lastResponse.locator('span')).toHaveText([
      'help', 'whoami', 'skills', 'experience', 'projects', 'contact', 'test', 'safe on', 'safe off', 'clear', 'exit',
    ]);
  });

  test('Repetir safe on o safe off no invierte el estado seleccionado', async ({ page }) => {
    const { run, input, lastResponse } = terminal(page);
    await expect(page.locator('#safe-mode-toggle')).toHaveCount(0);
    await run('safe on');
    await run('  SAFE ON  ');
    await expect(lastResponse).toContainText('Modo seguro activado');
    await expect(page.locator('html')).toHaveClass(/safe-mode/);
    await input.fill('safe of');
    await input.press('Tab');
    await expect(input).toHaveValue('safe off');
    await input.press('Enter');
    await run('safe off');
    await expect(lastResponse).toContainText('Modo seguro desactivado');
    await expect(page.locator('html')).not.toHaveClass(/safe-mode/);
  });

  test('safe off respeta la preferencia de movimiento reducido del dispositivo', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { run, dialog, lastResponse } = terminal(page);
    await run('safe on');
    await run('safe off');
    await expect(lastResponse).toContainText('movimiento reducido');
    await expect(dialog).toHaveCSS('animation-name', 'none');
  });

  test('whoami presenta a Camilo y su especialidad en automatización de pruebas', async ({ page }) => {
    const { run, entries } = terminal(page);
    await run('whoami');
    await expect(entries).toContainText('Soy Camilo Posada, QA Automation Engineer');
  });

  test('skills agrupa las herramientas por tipo de prueba, IA y CI/CD', async ({ page }) => {
    const { run, entries } = terminal(page);
    await run('skills');
    await expect(entries).toContainText(/E2E.*Playwright/s);
    await expect(entries).toContainText(/API.*Postman/s);
    await expect(entries).toContainText(/IA.*GitHub Copilot/s);
    await expect(entries).toContainText(/CI\/CD.*GitHub Actions/s);
  });

  test('experience ordena la trayectoria desde el puesto más reciente al más antiguo', async ({ page }) => {
    const { run, entries } = terminal(page);
    await run('experience');
    await expect(entries).toContainText(/Cognizant.*Signaturit.*Qaracter.*Inetum.*Gfi España/s);
  });

  test('projects ofrece el enlace al perfil de GitHub en una pestaña nueva', async ({ page }) => {
    const { run, log } = terminal(page);
    await run('projects');
    const github = log.getByRole('link', { name: /GitHub/ });
    await expect(github).toHaveAttribute('href', 'https://github.com/CamiloPosada19');
    await expect(github).toHaveAttribute('target', '_blank');
  });

  test('contact ofrece el correo de Camilo y el enlace a su perfil de LinkedIn', async ({ page }) => {
    const { run, log } = terminal(page);
    await run('contact');
    await expect(log.getByRole('link', { name: 'Email' })).toHaveAttribute('href', 'mailto:camilo.posada.acosta@gmail.com');
    await expect(log.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', 'https://www.linkedin.com/in/camiloposadaacosta');
  });

  test('test y la barra de navegación abren el mismo QUALITY CHECK de Playwright', async ({ page }) => {
    const { run, log, close } = terminal(page);
    await run('test');
    await expect(log).not.toContainText('Resultados simulados');
    const link = log.getByRole('link', { name: 'QUALITY CHECK' });
    const url = 'https://camiloposada19.github.io/portafolio/reporte/';
    await expect(link).toHaveAttribute('href', url);
    await expect(link).toHaveAttribute('target', '_blank');
    await close.click();
    const navbar = page.getByRole('navigation').getByRole('link', { name: 'QUALITY CHECK' });
    await expect(navbar).toBeInViewport({ ratio: 1 });
    await expect(navbar).toHaveAttribute('href', url);
    await expect(navbar).toHaveAttribute('target', '_blank');
  });

  test('Los alias en español devuelven las mismas respuestas que los comandos en inglés', async ({ page }) => {
    const { run, entries, lastResponse } = terminal(page);
    for (const [alias, command] of [
      ['ayuda', 'help'], ['experiencia', 'experience'], ['contacto', 'contact'], ['prueba', 'test'],
    ]) {
      await test.step(`Comparar «${alias}» con «${command}»`, async () => {
        await run(command);
        const response = await lastResponse.innerText();
        await run(alias);
        await expect(entries.last()).toContainText(alias);
        await expect(lastResponse).toHaveText(response, { useInnerText: true });
      });
    }
  });

  test('Los siete botones rápidos ejecutan su comando y devuelven el foco a la entrada', async ({ page }) => {
    const { dialog, input, entries } = terminal(page);
    for (const command of ['help', 'whoami', 'skills', 'experience', 'projects', 'contact', 'test']) {
      await test.step(`Pulsar «${command}»`, async () => {
        await dialog.getByRole('button', { name: command, exact: true }).click();
        await expect(entries.last().locator('strong').first()).toHaveText(command);
        await expect(entries.last()).not.toContainText('Comando desconocido');
        await expect(input).toBeFocused();
      });
    }
  });
});

test.describe('Terminal · Entrada e historial', () => {
  test('El botón de envío acepta mayúsculas y espacios alrededor del comando', async ({ page }) => {
    const { input, dialog, entries } = terminal(page);
    await input.fill('   SKILLS  ');
    await dialog.getByRole('button', { name: 'Ejecutar comando' }).click();
    await expect(entries).toContainText('Playwright');
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
  });

  test('Enviar solo espacios no añade respuestas ni comandos al historial', async ({ page }) => {
    const { run, entries, input } = terminal(page);
    await run('whoami');
    await run('   ');
    await expect(entries).toHaveCount(1);
    await input.press('ArrowUp');
    await expect(input).toHaveValue('whoami');
  });

  test('Un comando desconocido se muestra como texto, sugiere help y permite continuar', async ({ page }) => {
    const { run, log, entries } = terminal(page);
    await run('<img src=x>');
    await expect(log).toContainText('<img src=x>');
    await expect(log.locator('img')).toHaveCount(0);
    await expect(log).toContainText('Comando desconocido. Escribe help');
    await run('skills');
    await expect(entries.last()).toContainText('Cypress');
  });

  test('Tab completa una coincidencia única y respeta los prefijos ambiguos', async ({ page }) => {
    const { input } = terminal(page);
    await input.fill('ski');
    await input.press('Tab');
    await expect(input).toHaveValue('skills');
    await input.fill('ex');
    await input.press('Tab');
    await expect(input).toHaveValue('ex');
  });

  test('Al reabrir la terminal, las flechas recuperan comandos y restauran el borrador', async ({ page }) => {
    const { run, input, logo, log } = terminal(page);
    await run('skills');
    await run('experience');
    await input.press('Escape');
    await logo.click();
    await expect(log).toContainText('Cypress');
    await expect(log).toContainText('Signaturit');
    await input.fill('cont');
    for (const [key, value] of [
      ['ArrowUp', 'experience'], ['ArrowUp', 'skills'], ['ArrowUp', 'skills'],
      ['ArrowDown', 'experience'], ['ArrowDown', 'cont'],
    ]) {
      await input.press(key);
      await expect(input).toHaveValue(value);
    }
  });

  test('clear y el botón Limpiar borran la pantalla sin cerrar la terminal', async ({ page }) => {
    const { run, log, input, dialog } = terminal(page);
    await run('whoami');
    await run('clear');
    await expect(log).toBeEmpty();
    await expect(input).toBeFocused();
    await run('skills');
    await expect(log).toContainText('Playwright');
    await dialog.getByRole('button', { name: 'Limpiar' }).click();
    await expect(log).toBeEmpty();
    await expect(input).toBeFocused();
  });
});
