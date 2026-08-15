import { test } from '@fixtures/pageFixtures';

const PRODUCT_NAME = 'ADIDAS ORIGINAL';

test.describe('Checkout', () => {
  test.beforeEach(async ({ loginAsTestUser }) => {
    await loginAsTestUser();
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
