import { TodoPage } from '../pages/todomvc/todo.page';
import { test as base } from './base.fixture';

export const test = base.extend<{ todoPage: TodoPage }>({
  todoPage: async ({ page }, use) => {
    const todoPage = new TodoPage(page);
    await todoPage.goto();
    await use(todoPage);
  },
});

export { expect } from './base.fixture';
