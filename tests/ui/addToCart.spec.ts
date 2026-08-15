import { test, expect } from '@fixtures/pageFixtures';

const PRODUCT_NAME = 'ADIDAS ORIGINAL';

test.describe('Product catalogue & cart', () => {
  test.beforeEach(async ({ loginAsTestUser }) => {
    await loginAsTestUser();
  });

  test('finds a product via search', async ({ page, productsPage }) => {
    await productsPage.search('adidas');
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
