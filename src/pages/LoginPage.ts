import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly registerLink: Locator;
  readonly errorToast: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.locator('#userEmail');
    this.passwordInput = page.locator('#userPassword');
    this.loginButton = page.locator('#login');
    this.registerLink = page.getByText('Register here');
    // The app renders login/registration errors in a toastr popup.
    this.errorToast = page.locator('.toast-message, .toast-error');
  }

  async goto(): Promise<void> {
    await this.page.goto('/auth/login');
  }

  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async expectLoginSucceeded(): Promise<void> {
    await expect(this.page).toHaveURL(/dashboard\/dash/);
  }

  async expectErrorMessage(text: string | RegExp): Promise<void> {
    await expect(this.errorToast).toContainText(text);
  }
}
