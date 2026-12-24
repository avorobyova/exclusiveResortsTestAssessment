const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 45000,
  expect: { timeout: 7000 },
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://exclusiveresorts.com',
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    actionTimeout: 8000,
  },
  projects: ['chromium', 'webkit'].map((browserName) => ({
    name: browserName,
    use: { browserName },
  })),
});
