import type { Page } from '@playwright/test';

export function terminal(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Terminal interactiva' });
  const input = dialog.getByRole('textbox', { name: 'Comando' });
  const log = dialog.getByRole('log');
  const entries = log.getByRole('article');
  const logo = page.getByRole('button', { name: /CAMILO:\/\/QA/ });
  return {
    dialog,
    logo,
    hint: page.getByText('Pulsa el logo para abrir la terminal', { exact: true }),
    input,
    close: dialog.getByRole('button', { name: 'Cerrar terminal' }),
    log,
    entries,
    lastResponse: entries.last().locator('div'),
    shortcuts: dialog.getByRole('group', { name: 'Comandos rápidos' }).getByRole('button'),
    async open(path = './') {
      await page.goto(path);
      await logo.click();
    },
    async run(command: string) {
      await input.fill(command);
      await input.press('Enter');
    },
  };
}
