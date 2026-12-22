# AI usage

## Tools and what they were used for

I used **Claude Code** (Claude Opus 5.6). It wrote the first version of the framework, tests, CI
workflow and documents from the assignment brief. It also explored the three apps with small scripts
before writing tests, and ran the checks described below.

_TODO (Jagruti): say in your own words what you reviewed, changed or decided yourself._

## Where the AI output was wrong

Before writing tests, the AI explored Sauce Demo with a script. That script made two mistakes:

1. **An ambiguous locator.** It used `getByRole('button')` inside a product card, assuming the cart
   button was the only one. Playwright stopped with a strict mode error, "resolved to 3 elements",
   because the product image and title are also exposed as buttons. The page object now asks for the
   button by name.
2. **Reading the page too early.** It clicked a product and read the name straight away with
   `textContent()`. The output said that `standard_user` also opened the wrong products, which would
   have been a false bug report. The healthy user showing the same "defect" gave it away. The final
   test waits for the details page and uses a retrying assertion.

The second mistake is the same kind of bug as in the junior engineer's pull request.

## Where it saved time

It was quickest at the `problem_user` defect tests: finding what was broken, then writing one
expected-failure test for each defect. The risk is that such a test can "fail as expected" for the
wrong reason, for example because of a bad locator.

To check this, the same six tests were run as `standard_user` in a temporary copy of the project.
All six reported "Expected to fail, but passed", so the checks work for a healthy user and the
defects belong to `problem_user`.

Three more checks were run the same way:

- A test that failed on purpose still had its booking deleted (`GET` returned 404).
- A saved login was reused, then renewed when it was close to expiring.
- A test without a suite tag was rejected.
