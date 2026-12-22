# Reliability

## Result

`npx playwright test --repeat-each=5 --workers=4`, run on Windows 11 with Chromium on
22 December 2026:

| Tests                   | Passed | Failed | Flaky | Retries allowed | Time    |
| ----------------------- | ------ | ------ | ----- | --------------- | ------- |
| 150 (30 tests, 5 times) | 150    | 0      | 0     | 0               | 1.7 min |

Seven of the 30 tests are known defects marked with `test.fail()`. They count as passed because they
failed as expected: six for `problem_user` and one for Restful-Booker.

Nothing was flaky, so nothing was changed because of this run. One clean run does not prove there is
no flakiness, so these are the risks the suite was designed against.

## Risks designed against

| Risk                                 | What the suite does                                                                                                         |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Sauce Demo sessions end after 10 min | A long run could reuse a dead session. The role fixture logs in again when less than a minute is left.                      |
| Tests affecting each other           | Each test has its own browser context and cart. Each API test creates its own booking with a unique name.                   |
| Slow login for one user              | `performance_glitch_user` took about 5 s, which is also the default assertion timeout. Only that assertion gets 15 s.       |
| Restful-Booker sleeping              | Each worker waits up to 60 s for `/ping` before its first test, so waking up does not use a test's own timeout.             |
| Restful-Booker resetting its data    | Tests never use existing bookings. The "not found" test deletes its own booking instead of guessing an unused ID.           |
| Pages still loading                  | No fixed waits. Page checks use retrying assertions, and lint rules block `waitForTimeout`, `force` and forgotten `await`s. |
| Expected failures hiding real ones   | `test.fail()` comes right before the failing assertion, so a broken setup still fails the test.                             |

## Remaining risks

- All three apps are public sites we do not control. If one is down, its tests fail. CI allows one
  retry, and a test that needs it is reported as flaky.
- If Restful-Booker resets in the middle of a test, that test fails because its booking disappears.
- This run took under two minutes, so it did not reach the 10-minute session limit. Renewal was
  tested separately by making a saved session look almost expired.
