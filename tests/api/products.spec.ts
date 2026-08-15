import { test, expect } from '@fixtures/pageFixtures';

test.describe('Products API', () => {
  test('returns the full product catalogue for an authenticated user', async ({
    authenticatedApiClient,
  }) => {
    const products = await authenticatedApiClient.getAllProducts();

    expect(Array.isArray(products)).toBeTruthy();
    expect(products.length).toBeGreaterThan(0);

    const [first] = products;
    expect(first).toHaveProperty('_id');
    expect(first).toHaveProperty('productName');
    expect(first).toHaveProperty('productPrice');
  });

  test('rejects the request when no auth token is provided', async ({ request }) => {
    const res = await request.post('/product/get-all-products', { data: {} });
    expect(res.ok()).toBeFalsy();
  });
});
