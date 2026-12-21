import type { Locator, Page } from '@playwright/test';

export class HomePage {
  readonly page: Page;
  readonly heroTitle: Locator;
  readonly heroSubtitle: Locator;
  readonly heroPhoto: Locator;
  readonly stackPanel: Locator;
  readonly skillCards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heroTitle = page.getByTestId('home-hero-title');
    this.heroSubtitle = page.getByTestId('home-hero-subtitle');
    this.heroPhoto = page.getByTestId('home-hero-photo');
    this.stackPanel = page.getByTestId('home-stack-panel');
    this.skillCards = page.getByTestId('home-skill-card');
  }

  async navigate() {
    await this.page.goto('/portafolio/');
  }

  async isCursorBlinking(): Promise<boolean> {
    // El cursor pasa del título al subtítulo al terminar la escritura.
    return this.heroTitle.or(this.heroSubtitle).evaluateAll(elements =>
      elements.some(element => getComputedStyle(element, '::after').animationName === 'blink')
    );
  }
}
