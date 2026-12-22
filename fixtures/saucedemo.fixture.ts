import type { Browser, BrowserContext } from '@playwright/test';
import { apps, type SauceRole } from '../config/apps';
import { CartPage } from '../pages/saucedemo/cart.page';
import { CheckoutPage } from '../pages/saucedemo/checkout.page';
import { Header } from '../pages/saucedemo/header.component';
import { InventoryPage } from '../pages/saucedemo/inventory.page';
import { LoginPage } from '../pages/saucedemo/login.page';
import { ProductDetailsPage } from '../pages/saucedemo/product-details.page';
import { test as base } from './base.fixture';

type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>;

/** performance_glitch_user needs about 5 s to log in, so only the login wait is longer. */
export const SLOW_LOGIN_TIMEOUT = 15_000;

/** Log in again when a saved session has less than this left. It must outlast one test. */
const MIN_SESSION_LEFT_MS = 60_000;

const LOGGED_OUT: StorageState = { cookies: [], origins: [] };

async function logIn(browser: Browser, role: SauceRole): Promise<StorageState> {
  const context = await browser.newContext({
    baseURL: apps.saucedemo.baseURL,
    storageState: LOGGED_OUT,
  });
  try {
    const page = await context.newPage();
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(apps.saucedemo.roles[role]);
    await page.waitForURL('**/inventory.html', { timeout: SLOW_LOGIN_TIMEOUT });
    return await context.storageState();
  } finally {
    await context.close();
  }
}

function isFresh(state: StorageState): boolean {
  const session = state.cookies.find((cookie) => cookie.name === 'session-username');
  return !!session && session.expires * 1000 - Date.now() > MIN_SESSION_LEFT_MS;
}

interface SauceOptions {
  /** Who the test runs as. Use null to start logged out. */
  role: SauceRole | null;
}

interface SaucePages {
  loginPage: LoginPage;
  header: Header;
  inventoryPage: InventoryPage;
  productDetailsPage: ProductDetailsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
}

interface SauceWorkerFixtures {
  sessionFor: (role: SauceRole) => Promise<StorageState>;
}

export const test = base.extend<SauceOptions & SaucePages, SauceWorkerFixtures>({
  role: ['standard', { option: true }],

  // One login per role per worker. Sauce Demo sessions last about 10 minutes, so an old one
  // is renewed instead of being handed to a test that would then land on the login page.
  sessionFor: [
    async ({ browser }, use) => {
      const sessions = new Map<SauceRole, StorageState>();
      await use(async (role) => {
        const saved = sessions.get(role);
        if (saved && isFresh(saved)) return saved;
        const state = await logIn(browser, role);
        sessions.set(role, state);
        return state;
      });
    },
    { scope: 'worker' },
  ],

  // Playwright builds each test's own context from this, so tests share a login but not a cart.
  storageState: async ({ role, sessionFor }, use) => {
    await use(role ? await sessionFor(role) : LOGGED_OUT);
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  header: async ({ page }, use) => use(new Header(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  productDetailsPage: async ({ page }, use) => use(new ProductDetailsPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
});

export { expect } from './base.fixture';
