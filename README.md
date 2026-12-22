# QA automation framework

A Playwright + TypeScript framework that tests three public apps from one config:

| App (`APP=`)     | Playwright project   | What is tested                                            |
| ---------------- | -------------------- | --------------------------------------------------------- |
| `saucedemo`      | `saucedemo-ui`       | Login, inventory, checkout, access control, known defects |
| `restful-booker` | `restful-booker-api` | Token auth, booking lifecycle, negative cases, schemas    |
| `todomvc`        | `todomvc-ui`         | Add, edit, filter and clear todos                         |

**Successful CI run:** [all 30 tests, 22 December 2026](https://github.com/jagrutimachhi117/-qa-automation-assignment/actions/runs/50993083399)

More detail: [flaky test triage](docs/TRIAGE.md) · [reliability](docs/RELIABILITY.md) ·
[AI usage](docs/AI_USAGE.md)

## Setup

You need Node 20.19 or newer (ESLint 10 requires it).

```bash
npm ci
npx playwright install chromium
cp .env.example .env    # PowerShell: Copy-Item .env.example .env
```

Fill in the blank credentials in `.env`. They are public demo logins: the Sauce Demo password is on
its login page, and the Restful-Booker ones are in its
[API docs](https://restful-booker.herokuapp.com/apidoc). Then run:

```bash
npm test
npm run report    # opens the HTML report
```

## Running tests

| Run by  | Command                                                                                   |
| ------- | ----------------------------------------------------------------------------------------- |
| Tag     | `npm run test:smoke` or `npm run test:regression`                                         |
| Role    | `npx playwright test --grep "@problem_user"`                                              |
| App     | `APP=todomvc npx playwright test` (PowerShell: `$env:APP='todomvc'; npx playwright test`) |
| Project | `npx playwright test --project=restful-booker-api`                                        |

Role tags are `@standard_user`, `@locked_out_user`, `@problem_user` and
`@performance_glitch_user`. In PowerShell, clear the app filter with `Remove-Item Env:APP`. When
`APP` is set, the report is in `playwright-report/<app>`.

`npm run check` runs the type check, ESLint and Prettier.

## Structure

```text
config/      apps.ts describes every app; env.ts reads .env
fixtures/    base fixture, plus one fixture file per app
pages/       page objects, one folder per app
api/         API client and Zod schemas
test-data/   products, customer, booking factory
utils/       money and response helpers
tests/       specs, one folder per app, plus triage/
docs/        triage, reliability and AI usage notes
```

## Design decisions

- **One typed app registry.** `config/apps.ts` holds each app's URL, roles, tags and test folders.
  `playwright.config.ts` builds its projects from it and contains no app names.
- **One login per role per worker.** A worker fixture logs in once and keeps the `storageState` in
  memory. Each test still gets its own browser context, so carts are never shared. Sauce Demo
  sessions last 10 minutes, so the fixture logs in again when one is about to expire.
- **Choosing a role is one line:** `test.use({ role: 'problem' })`, or `null` for logged out.
- **Page objects hold locators and actions; tests hold assertions.** There is no base page class,
  because the pages had nothing real to share.
- **Slow user:** only the assertion after login gets a longer timeout. Global timeouts stay strict.
- **Known defects:** `test.fail()` is called inside the test, right before the failing assertion. If
  the setup breaks, the test fails for real instead of hiding behind the expected failure.
- **The API client returns raw responses and never asserts,** so positive and negative tests share
  it. `parseResponse` checks the status and schema and returns typed data.
- **Test data cleans itself up.** `createBooking` deletes its bookings in fixture teardown, which
  runs even when a test fails.
- **Untagged tests fail.** Otherwise they would silently be left out of smoke and regression runs.
- **Retries:** none locally, one in CI. A test that needs its retry is reported as flaky, not hidden.

Sauce Demo has 9 functional tests. The 6 `problem_user` tests are separate, because they document
defects.

### Restful-Booker behaviour worth knowing

- `POST /booking` with missing fields returns 500 instead of 400. This is marked as a known defect.
- Wrong credentials return status 200 with a `reason`, and a successful delete returns 201. The
  tests assert this current behaviour.

## Adding a third app

1. Add its variables to `.env.example` and your `.env`. If any are secret, also add them to the
   GitHub secrets and the workflow's `env` block.
2. Describe it in `config/apps.ts`: kind, base URL, test folder, tags and roles.
3. Add page objects in `pages/<app>/`, or a client in `api/<app>/`.
4. Add `fixtures/<app>.fixture.ts` that extends `base.fixture.ts`.
5. Add tagged specs in `tests/<app>/`.
6. Add the app name to the matrix in `.github/workflows/tests.yml`.

`playwright.config.ts` and the existing apps do not change.

## CI

[`tests.yml`](.github/workflows/tests.yml) runs smoke tests on pull requests and everything nightly
at 02:00 IST. It can also be started by hand. Each app runs in its own parallel job and uploads its
HTML report. Failed jobs also upload traces and screenshots. npm downloads are cached.

It needs three repository secrets: `SAUCE_PASSWORD`, `BOOKER_USERNAME` and `BOOKER_PASSWORD`. GitHub
does not share secrets with pull requests from forks, so those runs would fail.

## Left out, and what I would do with more time

- **Browsers:** only Chromium runs. I would add Firefox and WebKit to the nightly run.
- **Reporting:** there is one HTML report per app. I would merge them and track flaky tests over
  time.
- **Accessibility and visual checks:** not covered. I would start with axe on login and checkout.
- **API:** I would add filtering (`GET /booking?firstname=`) and boundary values for dates and
  prices.
- **Login:** I would get the session without the UI, if the app offered a login API.
