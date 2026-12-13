import { defineConfig, devices } from '@playwright/test';

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/familytree_e2e_test';
if (TEST_MONGO_URI.includes('mongodb+srv://')) {
  throw new Error('Refusing to run Playwright E2E tests against production MongoDB Atlas!');
}

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'Desktop Chrome',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : [
        {
          command: 'npm --prefix ../server start',
          port: 5001,
          reuseExistingServer: false,
          env: {
            NODE_ENV: 'test',
            PORT: '5001',
            MONGO_URI: TEST_MONGO_URI,
            CLIENT_URL: 'http://127.0.0.1:3000',
            JWT_SECRET: 'playwright_e2e_access_secret_32_chars_min',
            JWT_REFRESH_SECRET: 'playwright_e2e_refresh_secret_32_chars_min',
          },
        },
        {
          command: 'npm run dev -- --host 127.0.0.1 --port 3000',
          port: 3000,
          reuseExistingServer: false,
          env: {
            VITE_API_URL: 'http://127.0.0.1:5001/api',
          },
        },
      ],
});
