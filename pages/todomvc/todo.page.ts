import type { Locator, Page } from '@playwright/test';

export type TodoFilter = 'All' | 'Active' | 'Completed';

export class TodoPage {
  readonly newTodo: Locator;
  readonly items: Locator;
  readonly counter: Locator;
  readonly clearCompletedButton: Locator;

  constructor(private readonly page: Page) {
    this.newTodo = page.getByPlaceholder('What needs to be done?');
    this.items = page.getByTestId('todo-item');
    this.counter = page.getByTestId('todo-count');
    this.clearCompletedButton = page.getByRole('button', { name: 'Clear completed' });
  }

  async goto(): Promise<void> {
    // An empty path opens the base URL itself. '/' would drop its /todomvc/ part.
    await this.page.goto('');
  }

  item(text: string): Locator {
    return this.items.filter({ hasText: text });
  }

  async add(...todos: string[]): Promise<void> {
    for (const todo of todos) {
      await this.newTodo.fill(todo);
      await this.newTodo.press('Enter');
    }
  }

  async complete(text: string): Promise<void> {
    await this.item(text).getByRole('checkbox').check();
  }

  async edit(text: string, newText: string): Promise<void> {
    await this.item(text).getByText(text).dblclick();
    // Only one todo can be in edit mode, so its text box is unique on the page.
    const editor = this.page.getByRole('textbox', { name: 'Edit' });
    await editor.fill(newText);
    await editor.press('Enter');
  }

  async showOnly(filter: TodoFilter): Promise<void> {
    await this.page.getByRole('link', { name: filter, exact: true }).click();
  }

  async clearCompleted(): Promise<void> {
    await this.clearCompletedButton.click();
  }
}
