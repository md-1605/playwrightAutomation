import { Page } from '@playwright/test';

/**
 * Common behaviour shared by every page object.
 * The app is an Angular SPA driven by hash routing (#/dashboard/cart etc.),
 * so navigating between "pages" after the first load is done via in-app
 * clicks rather than full reloads, to preserve client-side state (the cart
 * is held in memory by an Angular service and is wiped by a hard navigation).
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }
}
