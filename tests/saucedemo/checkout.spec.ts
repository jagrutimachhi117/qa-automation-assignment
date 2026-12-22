import { expect, test } from '../../fixtures/saucedemo.fixture';
import { customer, products, TAX_RATE } from '../../test-data/saucedemo';
import { formatCents, toCents } from '../../utils/money';

test.describe('Cart and checkout', { tag: '@standard_user' }, () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test(
    'customer buys two products and is charged the right total',
    { tag: '@smoke' },
    async ({ inventoryPage, header, cartPage, checkoutPage }) => {
      const basket = [products.backpack, products.bikeLight];
      let subtotal = 0;
      for (const name of basket) {
        subtotal += toCents(await inventoryPage.price(name).innerText());
        await inventoryPage.addToCart(name);
      }
      const tax = Math.round(subtotal * TAX_RATE);

      await header.openCart();
      await expect(cartPage.itemNames).toHaveText(basket);

      await cartPage.checkout();
      await checkoutPage.submitCustomer(customer);
      await expect(checkoutPage.subtotal).toHaveText(`Item total: ${formatCents(subtotal)}`);
      await expect(checkoutPage.tax).toHaveText(`Tax: ${formatCents(tax)}`);
      await expect(checkoutPage.total).toHaveText(`Total: ${formatCents(subtotal + tax)}`);

      await checkoutPage.finish();
      await expect(checkoutPage.confirmation).toHaveText('Thank you for your order!');
      await expect(header.cartBadge).toHaveCount(0);
    },
  );

  test(
    'checkout is blocked when the postal code is missing',
    { tag: '@regression' },
    async ({ page, inventoryPage, header, cartPage, checkoutPage }) => {
      await inventoryPage.addToCart(products.backpack);
      await header.openCart();
      await cartPage.checkout();
      await checkoutPage.submitCustomer({ ...customer, postalCode: '' });

      await expect(checkoutPage.error).toHaveText('Error: Postal Code is required');
      await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
    },
  );
});
