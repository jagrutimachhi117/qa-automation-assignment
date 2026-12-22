import { test as base } from '@playwright/test';
import { apps, type AppConfig, type AppName } from '../config/apps';

export interface BaseOptions {
  /** Set per project in playwright.config.ts. */
  appName: AppName;
}

/** Shared by every app. App fixtures extend this instead of repeating it. */
export const test = base.extend<BaseOptions & { suiteTagGuard: void }>({
  appName: ['saucedemo', { option: true }],

  // An untagged test would silently be left out of every tagged run, so fail it loudly.
  suiteTagGuard: [
    async ({ appName }, use, testInfo) => {
      const { tags }: AppConfig = apps[appName];
      if (!testInfo.tags.some((tag) => tags.includes(tag))) {
        throw new Error(`"${testInfo.title}" needs one of these tags: ${tags.join(', ')}`);
      }
      await use();
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
