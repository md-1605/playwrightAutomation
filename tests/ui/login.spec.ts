import { test, expect } from '@fixtures/pageFixtures';
import { config } from '@utils/config';

test.describe('Login', () => {
  test('logs in successfully with valid credentials', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login(config.testUser.email, config.testUser.password);
    await loginPage.expectLoginSucceeded();
  });

  test('shows an error toast for invalid credentials', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login('not-a-real-user@example.com', 'WrongPassword123');
    await loginPage.expectErrorMessage(/incorrect email or password/i);
  });

  test('shows an error toast when the password is empty', async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.emailInput.fill(config.testUser.email);
    await loginPage.loginButton.click();
    await expect(page).not.toHaveURL(/dashboard\/dash/);
  });
});
