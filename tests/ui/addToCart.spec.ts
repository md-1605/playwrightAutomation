import { test, expect } from '@fixtures/pageFixtures';

const PRODUCT_NAME = 'ADIDAS ORIGINAL';

test.describe('Product catalogue & cart', () => {
  test.beforeEach(async ({ loginAsTestUser, clearCart }) => {
    // Log in first, then reset server-side cart state — clearCart reads
    // the session loginAsTestUser establishes rather than logging in
    // itself, so the order matters now. See clearCart's doc comment in
    // pageFixtures.ts for why.
    await loginAsTestUser();
    await clearCart();
  });

  test('finds a product via search', async ({ page, productsPage }) => {
    // The app's search is a case-sensitive substring match against the
    // catalogue's stored (upper-case) product names — confirmed live:
    // "adidas" returns 0 results, "ADIDAS" returns the expected product.
    await productsPage.search('ADIDAS');
    await productsPage.expectProductVisible(PRODUCT_NAME);
  });

  test('adds a product to the cart and reflects the updated cart badge', async ({
    productsPage,
  }) => {
    const before = (await productsPage.cartBadgeCount()) ?? '';
    await productsPage.addToCart(PRODUCT_NAME);
    await expect
      .poll(async () => productsPage.cartBadgeCount())
      .not.toBe(before);
  });

  test('added product appears in the cart page', async ({ page, productsPage, cartPage }) => {
    await productsPage.addToCart(PRODUCT_NAME);
    await productsPage.goToCart();
    await cartPage.expectProductInCart(PRODUCT_NAME);
  });
});