import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  readonly cartItems: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;
  readonly emptyCartMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.cartItems = page.locator('.items');
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
    this.continueShoppingButton = page.getByRole('button', { name: 'Continue Shopping' });
    this.emptyCartMessage = page.getByText('No Products in Your Cart');
  }

  private itemByName(productName: string): Locator {
    return this.cartItems.filter({ hasText: productName });
  }

  async expectProductInCart(productName: string): Promise<void> {
    await expect(this.itemByName(productName)).toBeVisible();
  }

  async itemCount(): Promise<number> {
    return this.cartItems.count();
  }

  async proceedToCheckout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
