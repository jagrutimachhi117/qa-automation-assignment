import { defineConfig, devices } from '@playwright/test';
import { apps, selectApps, type AppConfig } from './config/apps';
import type { BaseOptions } from './fixtures/base.fixture';

const isCI = !!process.env.CI;
// Each app writes to its own folder, so separate runs never overwrite each other.
const runName = process.env.APP || 'all';

export default defineConfig<BaseOptions>({
  testDir: './tests',
  outputDir: `./test-results/${runName}`,
  fullyParallel: true,
  forbidOnly: isCI,
  // One retry in CI absorbs public-site blips and is still reported as "flaky". None locally.
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: `playwright-report/${runName}` }],
    ...(isCI ? [['github'] as const] : []),
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },
  projects: selectApps().map((name) => {
    const app: AppConfig = apps[name];
    return {
      name: `${name}-${app.kind}`,
      testMatch: app.testDirs.map((dir) => `**/tests/${dir}/**/*.spec.ts`),
      use: {
        appName: name,
        baseURL: app.baseURL,
        ...(app.kind === 'ui' ? devices['Desktop Chrome'] : {}),
        ...(app.testIdAttribute ? { testIdAttribute: app.testIdAttribute } : {}),
      },
    };
  }),
});
