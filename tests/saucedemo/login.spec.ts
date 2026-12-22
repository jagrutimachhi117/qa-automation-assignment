import { apps } from '../../config/apps';
import { expect, SLOW_LOGIN_TIMEOUT, test } from '../../fixtures/saucedemo.fixture';
import { PRODUCT_COUNT, products } from '../../test-data/saucedemo';

const { roles } = apps.saucedemo;

test.describe('Login', () => {
  test.use({ role: null });

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test(
    'standard user reaches the product list',
    { tag: ['@smoke', '@standard_user'] },
    async ({ page, loginPage, header, inventoryPage }) => {
      await loginPage.login(roles.standard);

      await expect(page).toHaveURL(/\/inventory\.html$/);
      await expect(header.title).toHaveText('Products');
      await expect(inventoryPage.items).toHaveCount(PRODUCT_COUNT);
    },
  );

  test('wrong password is rejected', { tag: '@regression' }, async ({ page, loginPage }) => {
    await loginPage.login({ username: roles.standard.username, password: 'wrong-password' });

    await expect(loginPage.error).toContainText('Username and password do not match any user');
    await expect(page).not.toHaveURL(/inventory/);
  });

  test(
    'locked-out user is told why they cannot log in',
    { tag: ['@regression', '@locked_out_user'] },
    async ({ page, loginPage }) => {
      await loginPage.login(roles.lockedOut);

      await expect(loginPage.error).toContainText('this user has been locked out');
      await expect(page).not.toHaveURL(/inventory/);
    },
  );

  test(
    'slow user can log in and shop',
    { tag: ['@regression', '@performance_glitch_user'] },
    async ({ loginPage, header, inventoryPage }) => {
      await loginPage.login(roles.slow);

      // Only this known-slow step gets extra time. The global timeouts stay strict.
      await expect(inventoryPage.items).toHaveCount(PRODUCT_COUNT, {
        timeout: SLOW_LOGIN_TIMEOUT,
      });
      await inventoryPage.addToCart(products.backpack);
      await expect(header.cartBadge).toHaveText('1');
    },
  );
});

test.describe('Access control', () => {
  test.use({ role: null });

  test(
    'logged-out visitor is sent to login from a protected URL',
    { tag: '@smoke' },
    async ({ loginPage, inventoryPage }) => {
      await inventoryPage.goto();

      await expect(loginPage.error).toContainText(
        "You can only access '/inventory.html' when you are logged in",
      );
      await expect(loginPage.loginButton).toBeVisible();
      await expect(inventoryPage.items).toHaveCount(0);
    },
  );
});
