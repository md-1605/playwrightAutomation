import { test as base, expect, request } from '@playwright/test';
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
 *
 * `clearCart` resets the seeded test user's server-side cart via the API.
 * This suite authenticates as one shared account with no way to spin up
 * isolated test data per run, so cart/order specs call this at the start
 * of every test to get a deterministic starting state regardless of what
 * a previous run (or, before this suite was made to run serially, a
 * concurrently-running test) left behind.
 *
 * `clearCart` does NOT perform its own API login — see its implementation
 * below for why, and note that it must be called *after* `loginAsTestUser`
 * in a test's setup, since it reads the session that login established.
 */
type PageFixtures = {
  loginPage: LoginPage;
  productsPage: ProductsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  orderConfirmationPage: OrderConfirmationPage;
  loginAsTestUser: () => Promise<void>;
  clearCart: () => Promise<void>;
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

  /**
   * Clears the logged-in user's server-side cart via the API, without ever
   * performing its own API login.
   *
   * Every previous version of this fixture called `ApiClient.login()`
   * itself — first fresh every test, then cached once per worker, then
   * cached in a module-level singleton. All three still hit the same wall:
   * live runs kept showing that API-driven logins against the shared test
   * account eventually get answered with an HTML "405" debug page instead
   * of JSON, no matter how the calls were spaced out or deduplicated. A
   * real UI login through the app, by contrast, never failed once across
   * every run in this whole debugging process.
   *
   * So this fixture stops asking the API to authenticate at all. The app
   * already stores its session as a JWT in `localStorage['token']`
   * (confirmed live), and that token's own payload carries the `_id`
   * ApiClient needs as `userId` — so once `loginAsTestUser` has run, this
   * reads that token straight out of the page and primes a fresh
   * `ApiClient` with it via `useExistingSession`, skipping the network
   * login entirely. This is why `loginAsTestUser` must run before
   * `clearCart` in a test's setup now (previously the order was reversed,
   * since clearCart used to establish its own independent session).
   *
   * The request context created here doesn't need a `baseURL` — ApiClient
   * now builds fully-qualified URLs itself (see its doc comment), so it
   * works correctly no matter what project or context it's called from.
   */
  clearCart: async ({ page }, use) => {
    await use(async () => {
      const token = await page.evaluate(() => localStorage.getItem('token'));
      if (!token) {
        throw new Error(
          'clearCart() found no session token on the page — call loginAsTestUser() before clearCart().'
        );
      }
      const userId = ApiClient.userIdFromToken(token);

      const context = await request.newContext();
      try {
        const client = new ApiClient(context);
        client.useExistingSession(token, userId);
        const cartProducts = await client.getCartProducts();
        await Promise.all(cartProducts.map((product) => client.removeFromCart(product._id)));
      } finally {
        await context.dispose();
      }
    });
  },
});

export { expect };