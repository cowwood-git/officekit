import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:4321';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && node scripts/serve-dist.mjs',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], serviceWorkers: 'block' },
      testIgnore: [
        /real\//,
        /pwa\.spec\.ts/,
        /ocr\.spec\.ts/,
        /remove-bg\.spec\.ts/,
        /visual\.spec\.ts/,
      ],
    },
    {
      name: 'pwa',
      use: { ...devices['Desktop Chrome'], serviceWorkers: 'allow' },
      testMatch: /pwa\.spec\.ts/,
    },
    {
      name: 'visual',
      use: {
        ...devices['Desktop Chrome'],
        serviceWorkers: 'block',
        viewport: { width: 1280, height: 900 },
        deviceScaleFactor: 1,
        colorScheme: 'light',
        reducedMotion: 'reduce',
      },
      testMatch: /visual\.spec\.ts/,
    },
    {
      // 실제 파일 전수 테스트(e2e/real) — 먼저 `npm run corpus:fetch`. 오래 걸려 기본 CI에서 뺀다.
      name: 'real',
      use: { ...devices['Desktop Chrome'], serviceWorkers: 'block', acceptDownloads: true },
      testMatch: /real\/.*\.spec\.ts/,
      retries: 0,
    },
    {
      // 같은 전수 테스트를 폰 화면(터치·좁은 폭)으로. 파일을 넣은 뒤와 결과 화면이 옆으로 넘치는지도 본다.
      name: 'real-phone',
      use: { ...devices['Pixel 7'], serviceWorkers: 'block', acceptDownloads: true },
      testMatch: /real\/.*\.spec\.ts/,
      retries: 0,
    },
    {
      name: 'slow',
      use: { ...devices['Desktop Chrome'], serviceWorkers: 'block' },
      testMatch: /(ocr|remove-bg)\.spec\.ts/,
      timeout: 240_000,
    },
  ],
});
