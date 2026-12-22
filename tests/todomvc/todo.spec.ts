import { expect, test } from '../../fixtures/todomvc.fixture';

const MILK = 'Buy milk';
const BILLS = 'Pay bills';

test.describe('TodoMVC', () => {
  test(
    'added todos are listed, counted and kept after a reload',
    { tag: '@smoke' },
    async ({ page, todoPage }) => {
      await todoPage.add(MILK, BILLS);
      await expect(todoPage.items).toHaveText([MILK, BILLS]);
      await expect(todoPage.counter).toHaveText('2 items left');

      await page.reload();
      await expect(todoPage.items).toHaveText([MILK, BILLS]);
    },
  );

  test(
    'filters separate active and completed todos',
    { tag: '@regression' },
    async ({ todoPage }) => {
      await todoPage.add(MILK, BILLS);
      await todoPage.complete(MILK);
      await expect(todoPage.counter).toHaveText('1 item left');

      await todoPage.showOnly('Active');
      await expect(todoPage.items).toHaveText([BILLS]);

      await todoPage.showOnly('Completed');
      await expect(todoPage.items).toHaveText([MILK]);
    },
  );

  test('a todo can be edited', { tag: '@regression' }, async ({ todoPage }) => {
    await todoPage.add(MILK, BILLS);
    await todoPage.edit(MILK, 'Buy oat milk');

    await expect(todoPage.items).toHaveText(['Buy oat milk', BILLS]);
  });

  test(
    'clearing completed todos keeps the active ones',
    { tag: '@regression' },
    async ({ todoPage }) => {
      await todoPage.add(MILK, BILLS);
      await todoPage.complete(MILK);
      await todoPage.clearCompleted();

      await expect(todoPage.items).toHaveText([BILLS]);
      await expect(todoPage.clearCompletedButton).toBeHidden();
    },
  );
});
