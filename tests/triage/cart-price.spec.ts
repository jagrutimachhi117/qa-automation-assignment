import { expect, test } from '../../fixtures/saucedemo.fixture';
import { products } from '../../test-data/saucedemo';

/** Corrected version of the junior engineer's PR. The full review is in docs/TRIAGE.md. */
test.describe('Cart (corrected PR)', { tag: ['@regression', '@standard_user'] }, () => {
  // Each test builds its own cart, so they pass alone, in any order and in parallel.
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('adding an item updates the cart badge', async ({ inventoryPage, header }) => {
    await inventoryPage.addToCart(products.backpack);

    await expect(header.cartBadge).toHaveText('1');
  });

  test('cart shows the listed price and leads to checkout', async ({
    page,
    inventoryPage,
    header,
    cartPage,
  }) => {
    const listedPrice = await inventoryPage.price(products.backpack).innerText();
    await inventoryPage.addToCart(products.backpack);
    await header.openCart();

    await expect(cartPage.itemNames).toHaveText([products.backpack]);
    await expect(cartPage.itemPrices).toHaveText([listedPrice]);

    await cartPage.checkout();
    await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
  });
});
