import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductsPage extends BasePage {
  readonly searchBox: Locator;
  readonly productCards: Locator;
  readonly cartNavButton: Locator;
  readonly ordersNavLink: Locator;
  readonly signOutButton: Locator;

  constructor(page: Page) {
    super(page);
    this.searchBox = page.locator('input[placeholder="search"]:visible');
    this.productCards = page.locator('div.card');
    this.cartNavButton = page.locator('button[routerlink="/dashboard/cart"]');
    this.ordersNavLink = page.getByRole('button', { name: 'ORDERS' });
    this.signOutButton = page.getByRole('button', { name: 'Sign Out' });
  }

  async goto(): Promise<void> {
    await this.page.goto('#/dashboard/dash');
  }

  private cardByName(productName: string): Locator {
    return this.productCards.filter({ hasText: productName });
  }

  async addToCart(productName: string): Promise<void> {
    await this.cardByName(productName)
      .getByRole('button', { name: /add to cart/i })
      .click();
  }

  async viewProduct(productName: string): Promise<void> {
    await this.cardByName(productName).getByRole('button', { name: 'View' }).click();
  }

  async expectProductVisible(productName: string): Promise<void> {
    await expect(this.cardByName(productName)).toBeVisible();
  }

  async search(term: string): Promise<void> {
    await this.searchBox.fill(term);
    await this.searchBox.press('Enter');
  }

  async goToCart(): Promise<void> {
    await this.cartNavButton.click();
  }

  async cartBadgeCount(): Promise<string | null> {
    return this.cartNavButton.textContent();
  }
}
