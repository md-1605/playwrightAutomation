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
    // The app renders login/registration errors in an ngx-toastr popup.
    // Its DOM has nested elements carrying .toast-error and .toast-message
    // separately, so a combined CSS selector matches two nodes; the
    // semantic role="alert" the toast sets identifies the single message
    // element unambiguously.
    this.errorToast = page.getByRole('alert');
  }

  async goto(): Promise<void> {
    // Hash-routed SPA: a leading-slash path (e.g. "/auth/login") resolves
    // against baseURL as a root-relative URL and drops the "/client/#"
    // prefix entirely (per WHATWG URL resolution). A fragment-only
    // reference ("#/auth/login") correctly keeps baseURL's path and only
    // replaces the hash.
    await this.page.goto('#/auth/login');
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