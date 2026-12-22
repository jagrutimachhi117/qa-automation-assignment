# Flaky test triage

Corrected spec: [`tests/triage/cart-price.spec.ts`](../tests/triage/cart-price.spec.ts)

## What happened when it was run

The original spec was run three times (`--repeat-each=3`). "Add item" passed 3 of 3. "Checkout shows
correct price" **failed 3 of 3**, with a timeout waiting for `.inventory_item_price`.

So there are two separate problems. The second test is broken every time, not flaky: Playwright
gives each test a new browser context, so it opens `/cart.html` logged out and is sent to the login
page. The first test passed here, but its fixed wait and one-time check can fail on a slow CI
machine. This differs from the PR description ("passes locally most of the time"), so I would ask
the author how they ran it. Sharing one page or a saved login between the tests would explain it.

## Problems, ranked by impact

| #   | Problem                                                       | Why it causes flakiness or a misleading result                                                                                                                                                  |
| --- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Test 2 relies on the login and cart from test 1               | Each test gets a new context, so test 2 has no session and no cart. It cannot pass alone, and it failed in every run.                                                                           |
| 2   | `cartCount` is shared, and test 2 asserts it                  | Test 2 checks a number saved by test 1, not the page, so it proves nothing about the cart. In a new worker process it is `undefined`.                                                           |
| 3   | `serial` mode                                                 | It hides the dependency instead of removing it. If test 1 fails, test 2 is skipped, so one failure hides another. It also blocks parallel runs.                                                 |
| 4   | `waitForTimeout(3000)`                                        | A guess about speed. It is wasted time when the app is fast and does not wait for the thing we need when it is slow.                                                                            |
| 5   | `.count()` followed by `expect(cartCount).toBe(1)`            | `count()` reads once and does not wait, so it can run before the badge appears. It also counts badge _elements_, not items: with two items in the cart it still returns 1.                      |
| 6   | `click({ force: true })`                                      | Skips the checks that a user could really click the button, so the test can pass when the button is covered or disabled.                                                                        |
| 7   | Nothing is checked after clicking Checkout                    | The test is named "checkout shows correct price", but it would pass if the button did nothing.                                                                                                  |
| 8   | XPath by position, `div[1]//button`                           | It means "whichever product is first". A new product or sort order silently changes what is tested, and then the price check fails for an unrelated reason.                                     |
| 9   | `textContent()` followed by `toBe('$29.99')`                  | It waits for the element but reads its text only once, so there is no retry if the text updates. The fixed price also breaks when the catalogue changes, even if the cart is right.             |
| 10  | URL, username and password written in the spec; no suite tags | It cannot run against another environment, credentials end up in Git, and untagged tests are left out of our `@smoke` and `@regression` runs. Not a cause of flakiness, but a maintenance cost. |

## PR review comments

> Thanks for picking this up. Cart and checkout are exactly the flows we want covered, and the steps
> read clearly. The main theme below is making each test stand on its own. Happy to pair on it if
> that is useful.

**blocker** · `page.goto('.../cart.html')` in test 2
Playwright gives every test a clean browser, so this one starts logged out with an empty cart. Try
running it alone with `--grep "checkout shows"` and open the trace: you will see the login page.
Could each test create the state it needs? Our `saucedemo.fixture` already logs you in, so it only
takes a line or two.

**blocker** · `let cartCount` and `expect(cartCount).toBe(1)` in test 2
This checks a variable from the previous test, so it stays green even if the cart is broken. Let's
assert what the user sees on the page and remove the shared variable.

**blocker** · `waitForTimeout(3000)`
I know this one is tempting! The catch is that no number is right: too short on a busy CI machine,
too long everywhere else. Playwright's `click()` already waits for the button, so you can delete
this line.

**blocker** · `.count()` then `toBe(1)`
`count()` looks once and moves on, which is a likely source of random CI failures. It also counts
badges rather than items, so it returns 1 with two products in the cart.
`await expect(header.cartBadge).toHaveText('1')` retries and checks the real number.

**blocker** · `{ force: true }`
This tells Playwright to click even if a user could not. Was something blocking the click? If so,
that may be a real bug, and I would like us to find it. Otherwise it is safe to remove.

**suggestion** · `test.describe.configure({ mode: 'serial' })`
Once the tests are independent you will not need this, and they can run in parallel.

**suggestion** · end of test 2
What should happen after clicking Checkout? An assertion here, such as the URL of the next step,
would make the test live up to its name.

**suggestion** · `//div[@class="inventory_list"]/div[1]//button`
This picks whichever product is first today. `inventoryPage.addToCart('Sauce Labs Backpack')` says
what you mean and survives re-sorting.

**suggestion** · `textContent()` then `toBe('$29.99')`
Two ideas: use `toHaveText`, which retries, and compare with the price on the product list instead
of a fixed value. That tests the real rule: the cart charges what the shop advertised.

**suggestion** · URL and credentials in the spec
Please take these from the config and fixtures, so the test runs in any environment and no
credentials are committed.

**nit** · test names and tags
Please add `@smoke` or `@regression` so CI picks the tests up. "Adding an item updates the cart
badge" would also tell us more in a failure report than "add item and verify cart".

**Verdict: changes requested.** The coverage idea is good, and most of this gets simpler once the
fixture handles login.

## What changed in the corrected spec

- Each test adds its own product and starts logged in through the role fixture. Serial mode and the
  shared variable are gone.
- Every check on the page is a retrying assertion. There are no fixed waits and no forced clicks.
- The product is chosen by name, and the cart price is compared with the product list price.
- Clicking Checkout is now verified.
