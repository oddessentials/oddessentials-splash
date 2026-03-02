import { defineConfig, devices } from '@playwright/test';

const viewports = [
  { name: 'compact', width: 320, height: 568 },
  { name: 'standard', width: 768, height: 1024 },
  { name: 'wide', width: 1440, height: 900 },
];

export default defineConfig({
  testDir: './tests',
  snapshotDir: './snapshots',
  fullyParallel: false,
  reporter: [['html', { outputFolder: '../playwright-report' }]],
  outputDir: '../test-results',

  use: {
    baseURL: 'http://localhost:4173',
    screenshot: 'only-on-failure',
    video: 'off',
  },

  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.001,
    },
  },

  projects: viewports.map(({ name, width, height }) => ({
    name,
    use: {
      ...devices['Desktop Chrome'],
      channel: 'chromium',
      launchOptions: {
        args: ['--use-gl=swiftshader', '--no-sandbox', '--disable-setuid-sandbox'],
      },
      viewport: { width, height },
    },
  })),

  webServer: [
    {
      command: 'npm run preview',
      port: 4173,
      reuseExistingServer: !process.env.CI,
      timeout: 30000,
    },
    {
      command: 'npm run dev',
      port: 5173,
      reuseExistingServer: !process.env.CI,
      timeout: 30000,
    },
  ],
});
