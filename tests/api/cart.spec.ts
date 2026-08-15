import { test, expect } from '@fixtures/pageFixtures';

test.describe('Cart API', () => {
  test('adding a product increases the cart count and appears in cart products', async ({
    authenticatedApiClient,
  }) => {
    const products = await authenticatedApiClient.getAllProducts();
    const product = products[0];

    const countBefore = await authenticatedApiClient.getCartCount();

    const addRes = await authenticatedApiClient.addToCart(product);
    expect(addRes.ok()).toBeTruthy();

    await expect
      .poll(() => authenticatedApiClient.getCartCount())
      .toBeGreaterThan(countBefore);

    const cartProducts = await authenticatedApiClient.getCartProducts();
    expect(cartProducts.some((p) => p._id === product._id)).toBeTruthy();
  });

  test('removing a product from the cart takes it out of cart products', async ({
    authenticatedApiClient,
  }) => {
    const products = await authenticatedApiClient.getAllProducts();
    const product = products[1] ?? products[0];

    await authenticatedApiClient.addToCart(product);
    await expect
      .poll(async () => {
        const cartProducts = await authenticatedApiClient.getCartProducts();
        return cartProducts.some((p) => p._id === product._id);
      })
      .toBeTruthy();

    const removeRes = await authenticatedApiClient.removeFromCart(product._id);
    expect(removeRes.ok()).toBeTruthy();

    await expect
      .poll(async () => {
        const cartProducts = await authenticatedApiClient.getCartProducts();
        return cartProducts.some((p) => p._id === product._id);
      })
      .toBeFalsy();
  });
});
