import { test as base, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { ProductsPage } from '@pages/ProductsPage';
import { CartPage } from '@pages/CartPage';
import { CheckoutPage } from '@pages/CheckoutPage';
import { OrderConfirmationPage } from '@pages/OrderConfirmationPage';
import { ApiClient } from '@api/ApiClient';
import { config } from '@utils/config';

/**
 * Custom Playwright fixtures.
 *
 * UI specs get every page object pre-instantiated (no `new XyzPage(page)`
 * boilerplate in test files) plus a `loginAsTestUser` convenience helper.
 *
 * API specs get two flavours of `ApiClient`:
 *  - `apiClient`: unauthenticated, for exercising login/register/negative
 *    cases directly.
 *  - `authenticatedApiClient`: already logged in as the seeded test user,
 *    for specs that only care about post-auth behaviour (cart, orders).
 */
type PageFixtures = {
  loginPage: LoginPage;
  productsPage: ProductsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  orderConfirmationPage: OrderConfirmationPage;
  loginAsTestUser: () => Promise<void>;
};

type ApiFixtures = {
  apiClient: ApiClient;
  authenticatedApiClient: ApiClient;
};

export const test = base.extend<PageFixtures & ApiFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  productsPage: async ({ page }, use) => {
    await use(new ProductsPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  orderConfirmationPage: async ({ page }, use) => {
    await use(new OrderConfirmationPage(page));
  },

  loginAsTestUser: async ({ page }, use) => {
    await use(async () => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(config.testUser.email, config.testUser.password);
      await loginPage.expectLoginSucceeded();
    });
  },

  apiClient: async ({ request }, use) => {
    await use(new ApiClient(request));
  },

  authenticatedApiClient: async ({ request }, use) => {
    const client = new ApiClient(request);
    await client.login(config.testUser.email, config.testUser.password);
    await use(client);
  },
});

export { expect };
