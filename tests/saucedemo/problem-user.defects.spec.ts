import { expect, test } from '../../fixtures/saucedemo.fixture';
import { customer, PRODUCT_COUNT, products } from '../../test-data/saucedemo';

/**
 * Known defects for problem_user. Each test describes the CORRECT behaviour.
 *
 * test.fail() is called in the body, right before the assertion that hits the defect. If the
 * setup above it breaks, the test fails for real instead of hiding behind the expected failure.
 * Once a defect is fixed, Playwright reports "Expected to fail, but passed": remove the marker.
 */
test.describe('problem_user known defects', { tag: ['@regression', '@problem_user'] }, () => {
  test.use({ role: 'problem' });

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await expect(inventoryPage.items).toHaveCount(PRODUCT_COUNT);
  });

  test('each product shows its own image', async ({ inventoryPage }) => {
    const sources = await inventoryPage.images.evaluateAll((images) =>
      images.map((image) => image.getAttribute('src')),
    );
    expect(sources).toHaveLength(PRODUCT_COUNT);

    test.fail(true, 'DEFECT: every product shows the same "404" placeholder image');
    expect(new Set(sources).size).toBe(PRODUCT_COUNT);
  });

  test('sorting changes the product order', async ({ inventoryPage }) => {
    const names = await inventoryPage.names.allTextContents();
    await inventoryPage.sortBy('za');

    test.fail(true, 'DEFECT: choosing a sort order does nothing');
    await expect(inventoryPage.names).toHaveText([...names].sort().reverse());
  });

  test('every product can be added to the cart', async ({ inventoryPage, header }) => {
    await inventoryPage.addToCart(products.backpack);
    await expect(header.cartBadge).toHaveText('1');
    await inventoryPage.addToCart(products.fleeceJacket);

    test.fail(true, 'DEFECT: "Add to cart" does nothing for some products, e.g. Fleece Jacket');
    await expect(header.cartBadge).toHaveText('2');
  });

  test('a product can be removed from the product list', async ({ inventoryPage, header }) => {
    await inventoryPage.addToCart(products.backpack);
    await expect(header.cartBadge).toHaveText('1');
    await inventoryPage.removeFromCart(products.backpack);

    test.fail(true, 'DEFECT: "Remove" on the product list does nothing');
    await expect(header.cartBadge).toHaveCount(0);
  });

  test('a product link opens that product', async ({ inventoryPage, productDetailsPage }) => {
    await inventoryPage.openDetails(products.backpack);
    await expect(productDetailsPage.backButton).toBeVisible();

    test.fail(true, 'DEFECT: product links open a different product');
    await expect(productDetailsPage.name).toHaveText(products.backpack);
  });

  test('checkout accepts a last name', async ({
    inventoryPage,
    header,
    cartPage,
    checkoutPage,
  }) => {
    await inventoryPage.addToCart(products.backpack);
    await header.openCart();
    await cartPage.checkout();
    await checkoutPage.firstName.fill(customer.firstName);
    await expect(checkoutPage.firstName).toHaveValue(customer.firstName);
    await checkoutPage.lastName.fill(customer.lastName);

    test.fail(true, 'DEFECT: typing a last name overwrites the first name, blocking checkout');
    await expect(checkoutPage.lastName).toHaveValue(customer.lastName);
  });
});
