import { expect, test } from '../../fixtures/saucedemo.fixture';
import { PRODUCT_COUNT, products } from '../../test-data/saucedemo';
import { formatCents, toCents } from '../../utils/money';

test.describe('Inventory', { tag: '@standard_user' }, () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await expect(inventoryPage.items).toHaveCount(PRODUCT_COUNT);
  });

  test('products sort by name and by price', { tag: '@regression' }, async ({ inventoryPage }) => {
    // Expected orders come from the page's own data, so a price change does not break the test.
    const names = await inventoryPage.names.allTextContents();
    const cents = (await inventoryPage.prices.allTextContents()).map(toCents);
    const lowToHigh = [...cents].sort((a, b) => a - b).map(formatCents);

    await inventoryPage.sortBy('za');
    await expect(inventoryPage.names).toHaveText([...names].sort().reverse());

    await inventoryPage.sortBy('lohi');
    await expect(inventoryPage.prices).toHaveText(lowToHigh);

    await inventoryPage.sortBy('hilo');
    await expect(inventoryPage.prices).toHaveText([...lowToHigh].reverse());
  });

  test(
    'adding and removing items updates the cart badge',
    { tag: '@smoke' },
    async ({ inventoryPage, header }) => {
      await inventoryPage.addToCart(products.backpack);
      await inventoryPage.addToCart(products.bikeLight);
      await expect(header.cartBadge).toHaveText('2');

      await inventoryPage.removeFromCart(products.backpack);
      await expect(header.cartBadge).toHaveText('1');
      await expect(inventoryPage.addButton(products.backpack)).toBeVisible();
      await expect(inventoryPage.removeButton(products.bikeLight)).toBeVisible();
    },
  );
});
