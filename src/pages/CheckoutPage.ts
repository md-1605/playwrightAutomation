import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CheckoutPage extends BasePage {
  readonly countryInput: Locator;
  readonly termsCheckbox: Locator;
  readonly placeOrderLink: Locator;
  readonly couponInput: Locator;

  constructor(page: Page) {
    super(page);
    this.countryInput = page.locator('input[placeholder="Select Country"]');
    this.termsCheckbox = page.locator('input[type="checkbox"]').first();
    // "Place Order" is rendered as an <a>, not a <button>, in this app.
    this.placeOrderLink = page.getByRole('link', { name: 'Place Order' });
    this.couponInput = page.locator('input[name="coupon"]');
  }

  /**
   * The country field is powered by the `ngxtypeahead` directive: typing a
   * few characters opens a dropdown of matching country buttons that must
   * be clicked. Live testing against the real site surfaced two distinct
   * failure modes that this method guards against:
   *
   *  1. `.fill()` / setting `.value` directly does NOT reliably register
   *     with the directive's own keyup listener, so the dropdown never
   *     opens at all — real, per-character keystrokes are required.
   *  2. The directive re-renders the dropdown as you type and can steal
   *     document focus mid-sequence, silently swallowing the next
   *     keystroke (confirmed live: typing "indi" repeatedly landed as
   *     "ind" with `document.activeElement` no longer the input). To
   *     defend against this, focus is re-asserted before every single
   *     character instead of trusting it to hold for the whole string.
   *
   * On top of that, the whole sequence is wrapped in a retry loop that
   * clears the field and retypes from scratch if the expected dropdown
   * option still hasn't appeared in time.
   */
  async selectCountry(partialName: string, maxAttempts = 4): Promise<void> {
    const option = this.page.getByRole('button', { name: partialName, exact: false }).first();

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      await this.countryInput.click();
      await this.countryInput.press('Control+A');
      await this.countryInput.press('Backspace');

      for (const char of partialName) {
        const isFocused = await this.countryInput.evaluate(
          (el) => el === document.activeElement
        );
        if (!isFocused) {
          await this.countryInput.click();
        }
        await this.countryInput.press(char);
        await this.page.waitForTimeout(150);
      }

      try {
        await option.waitFor({ state: 'visible', timeout: 3000 });
        await option.click();
        return;
      } catch {
        if (attempt === maxAttempts) {
          const currentValue = await this.countryInput.inputValue();
          throw new Error(
            `Country dropdown option for "${partialName}" did not appear after ${maxAttempts} attempts ` +
              `(last typed value was "${currentValue}")`
          );
        }
        // Dropdown didn't render in time — loop and retry with a fresh type sequence.
      }
    }
  }

  async acceptTerms(): Promise<void> {
    if (!(await this.termsCheckbox.isChecked())) {
      await this.termsCheckbox.check();
    }
  }

  async placeOrder(): Promise<void> {
    await this.placeOrderLink.click();
  }

  async checkout(country: string): Promise<void> {
    await this.selectCountry(country);
    await this.acceptTerms();
    await this.placeOrder();
  }
}
