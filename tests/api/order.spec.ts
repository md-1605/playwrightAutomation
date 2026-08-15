import { test, expect } from '@fixtures/pageFixtures';

test.describe('Order API', () => {
  test('creates an order for a product and fetches its details', async ({
    authenticatedApiClient,
  }) => {
    const products = await authenticatedApiClient.getAllProducts();
    const product = products[0];

    const createRes = await authenticatedApiClient.createOrder([
      { country: 'India', productOrderedId: product._id },
    ]);
    expect(createRes.status()).toBe(201);

    const createBody = await createRes.json();
    expect(createBody.message).toMatch(/order placed successfully/i);
    expect(Array.isArray(createBody.orders)).toBeTruthy();
    expect(createBody.orders.length).toBeGreaterThan(0);

    const [orderId] = createBody.orders;
    const detailsRes = await authenticatedApiClient.getOrderDetails(orderId);
    expect(detailsRes.ok()).toBeTruthy();

    const detailsBody = await detailsRes.json();
    expect(detailsBody.data._id).toBe(orderId);
    expect(detailsBody.data.productOrderedId).toBe(product._id);
    expect(detailsBody.data.country).toBe('India');
  });

  test('rejects order creation without authentication', async ({ request }) => {
    const res = await request.post('/order/create-order', {
      data: { orders: [{ country: 'India', productOrderedId: 'irrelevant' }] },
    });
    expect(res.ok()).toBeFalsy();
  });
});
