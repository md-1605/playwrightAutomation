import { test, expect } from '@fixtures/pageFixtures';
import { config } from '@utils/config';

test.describe('Auth API', () => {
  test('registers a brand-new user successfully', async ({ apiClient }) => {
    // lastName has a 20-character server-side limit, so keep the uniqueness
    // suffix short rather than using the full Date.now() timestamp.
    const unique = Date.now().toString().slice(-6);
    const res = await apiClient.register({
      firstName: 'Framework',
      lastName: `User${unique}`,
      userEmail: `framework.test.${unique}@example.com`,
      userPassword: 'Test@1234',
      userMobile: '9940626046',
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.message).toMatch(/registered successfully/i);
  });

  test('rejects registration with an already-used email', async ({ apiClient }) => {
    const res = await apiClient.register({
      firstName: 'Duplicate',
      lastName: 'Registration',
      userEmail: config.testUser.email,
      userPassword: config.testUser.password,
      userMobile: config.testUser.mobile,
    });

    expect(res.ok()).toBeFalsy();
  });

  test('logs in with valid credentials and returns a token', async ({ apiClient }) => {
    const body = await apiClient.login(config.testUser.email, config.testUser.password);

    expect(body.token).toBeTruthy();
    expect(body.userId).toBeTruthy();
  });

  test('rejects login with an incorrect password', async ({ request }) => {
    const res = await request.post('/auth/login', {
      data: { userEmail: config.testUser.email, userPassword: 'DefinitelyWrongPassword' },
    });

    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.message).toMatch(/incorrect email or password/i);
  });
});
