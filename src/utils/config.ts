import * as dotenv from 'dotenv';

dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". Copy .env.example to .env and fill it in.`
    );
  }
  return value;
}

export const config = {
  uiBaseUrl: required('UI_BASE_URL', 'https://rahulshettyacademy.com/client/#'),
  apiBaseUrl: required('API_BASE_URL', 'https://rahulshettyacademy.com/api/ecom'),
  testUser: {
    email: required('TEST_USER_EMAIL'),
    password: required('TEST_USER_PASSWORD'),
    mobile: process.env.TEST_USER_MOBILE ?? '9999999999',
  },
};
