import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page object for the post-checkout confirmation screen
 * (`#/dashboard/thanks`). Locators here favour flexible, text-based
 * matching over brittle CSS selectors, since this screen is only ever
 * reached at the end of the full checkout flow and is the hardest part
 * of the app to re-verify selector-by-selector in isolation.
 */
export class OrderConfirmationPage extends BasePage {
  readonly confirmationBanner: Locator;
  readonly orderIdText: Locator;
  readonly homeLink: Locator;

  constructor(page: Page) {
    super(page);
    this.confirmationBanner = page.getByText(/thank\s*you/i);
    // The confirmation view renders the newly created order's id as part of
    // its body copy; match it loosely by label rather than a fixed CSS path.
    this.orderIdText = page.getByText(/order\s*id/i);
    this.homeLink = page.getByRole('link', { name: /home/i });
  }

  async expectOrderConfirmed(): Promise<void> {
    await expect(this.page).toHaveURL(/dashboard\/thanks/);
    await expect(this.confirmationBanner).toBeVisible();
  }

  /**
   * Extracts the order id from the confirmation screen's own text rather
   * than a specific element, since this is the most resilient thing to
   * assert on given how tightly this screen's markup is coupled to the
   * app's internal routing state.
   */
  async getOrderId(): Promise<string | null> {
    const bodyText = await this.page.locator('body').innerText();
    const match = bodyText.match(/order\s*id\s*[:#]?\s*([a-zA-Z0-9]+)/i);
    return match ? match[1] : null;
  }
}
