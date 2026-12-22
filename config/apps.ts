import { requireEnv } from './env';

export interface Credentials {
  username: string;
  password: string;
}

export interface AppConfig {
  kind: 'ui' | 'api';
  baseURL: string;
  /** Folders under tests/ that belong to this app. */
  testDirs: string[];
  /** Suite tags this app uses. Every test must carry at least one (see fixtures/base.fixture.ts). */
  tags: string[];
  /** Attribute behind getByTestId(). Playwright's default is data-testid. */
  testIdAttribute?: string;
  roles: Record<string, Credentials>;
}

const sauceUser = (username: string): Credentials => ({
  username,
  get password() {
    return requireEnv('SAUCE_PASSWORD');
  },
});

/**
 * The single place where an application is described.
 * Env values are getters, so running one app never needs another app's variables.
 */
export const apps = {
  saucedemo: {
    kind: 'ui',
    get baseURL() {
      return requireEnv('SAUCE_BASE_URL');
    },
    testDirs: ['saucedemo', 'triage'],
    tags: ['@smoke', '@regression'],
    testIdAttribute: 'data-test',
    roles: {
      standard: sauceUser('standard_user'),
      lockedOut: sauceUser('locked_out_user'),
      problem: sauceUser('problem_user'),
      slow: sauceUser('performance_glitch_user'),
    },
  },
  'restful-booker': {
    kind: 'api',
    get baseURL() {
      return requireEnv('BOOKER_BASE_URL');
    },
    testDirs: ['restful-booker'],
    tags: ['@smoke', '@regression'],
    roles: {
      admin: {
        get username() {
          return requireEnv('BOOKER_USERNAME');
        },
        get password() {
          return requireEnv('BOOKER_PASSWORD');
        },
      },
    },
  },
  todomvc: {
    kind: 'ui',
    get baseURL() {
      return requireEnv('TODOMVC_BASE_URL');
    },
    testDirs: ['todomvc'],
    tags: ['@smoke', '@regression'],
    roles: {},
  },
} satisfies Record<string, AppConfig>;

export type AppName = keyof typeof apps;
export type SauceRole = keyof typeof apps.saucedemo.roles;

const appNames = Object.keys(apps) as AppName[];

/** Returns the app named by APP, or every app when APP is not set. */
export function selectApps(requested = process.env.APP): AppName[] {
  if (!requested) return appNames;
  const match = appNames.find((name) => name === requested);
  if (!match) {
    throw new Error(`Unknown APP "${requested}". Use one of: ${appNames.join(', ')}`);
  }
  return [match];
}
