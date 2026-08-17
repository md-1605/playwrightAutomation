import { test } from '@fixtures/pageFixtures';

const PRODUCT_NAME = 'ADIDAS ORIGINAL';

test.describe('Checkout', () => {
  test.beforeEach(async ({ loginAsTestUser, clearCart }) => {
    // Log in first, then reset server-side cart state — clearCart reads
    // the session loginAsTestUser establishes rather than logging in
    // itself, so the order matters now (see pageFixtures.ts). A clean cart
    // still matters here specifically: leftover items from another test
    // would add extra checkout line items, and CheckoutPage only drives a
    // single country typeahead.
    await loginAsTestUser();
    await clearCart();
  });

  test('places an order end-to-end from product search to confirmation', async ({
    productsPage,
    cartPage,
    checkoutPage,
    orderConfirmationPage,
  }) => {
    await productsPage.addToCart(PRODUCT_NAME);
    await productsPage.goToCart();
    await cartPage.proceedToCheckout();

    // The country field is an Angular typeahead with known flakiness under
    // automation (see CheckoutPage.selectCountry for details) — this call
    // retries internally, so no extra handling is needed here.
    await checkoutPage.checkout('India');

    await orderConfirmationPage.expectOrderConfirmed();
  });
});