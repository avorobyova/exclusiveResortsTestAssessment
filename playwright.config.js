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
  projects: [
    {
      name: 'chromium',
      // Use a visible window on macOS and a virtual display in Linux CI.
      use: {
        browserName: 'chromium',
        headless: process.platform !== 'darwin' && process.env.CHROMIUM_HEADED !== '1',
      },
    },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
});
