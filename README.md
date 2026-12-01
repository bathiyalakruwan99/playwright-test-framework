# Playwright tests for Toolshop

Playwright and TypeScript tests for [Toolshop](https://practicesoftwaretesting.com), a public demo shop for practising test automation, and its API at https://api.practicesoftwaretesting.com.

**56 tests in 14 files** — unit 5, API 38, UI 11, end-to-end 2. Last local full run: 56 passed in 1.2 min (2026-12-01).

![HTML report](docs/report.png)

## Why

A practice site is easy to test once and hard to test repeatably. Toolshop recreates all of its data every hour, its shared demo accounts are locked, and stock runs out as orders are placed. This suite is built around that: each test registers its own user, reads expected values from the API at run time instead of hard-coding them, and checks the same behaviour through the UI, the API, or both.

## What it tests

| Area | Tests | What is checked |
| --- | --- | --- |
| auth | 10 | UI login (valid, wrong password, empty form); API register, login, users/me; 401, 409 and 422 error responses |
| catalog | 13 | Search, sort by price and name, price range, category filter; the UI is compared with the API at run time |
| cart | 8 | UI guest-cart quantities and totals; API create/add/update/remove lifecycle; quantity boundaries 0, 1, 99, 100 |
| checkout | 1 | One cash-on-delivery order per run; the invoice is then verified through the API (lines, unit price, totals) |
| hybrid | 1 | Cart built through the API, checked in the UI by injecting the login token and cart id into browser storage |
| API contract | 18 | Hand-written JSON schemas checked with ajv; error responses (401, 404, 422); paging edge cases |
| unit | 5 | The reseed guard's wait window and its on/off switch |

## Known bugs found

Two tests are marked `test.fail()`, which Playwright counts as passed while the bug exists. If the site fixes a bug, that test starts failing and must be updated.

- TS-001 — `POST /carts/{id}` with quantity 0 or 100 returns 404 instead of the documented 422 (`tests/api/cart.spec.ts`).
- TS-002 — `GET /products?sort=bogus,asc` returns HTTP 500 (`tests/api/errors.spec.ts`).

## Quick start

```sh
npm ci
npx playwright install chromium
npm test
npm run report
```

Requires Node >= 22.13. Dev dependencies: Playwright 1.65.1, TypeScript 6.0.3, ajv 8.20.0, ESLint.

## Configuration

Copy `.env.example` to `.env` (loaded automatically if present) or set the environment variables directly:

- `BASE_URL` — default `https://practicesoftwaretesting.com`
- `API_URL` — default `https://api.practicesoftwaretesting.com`
- `RESEED_GUARD=off` — disables the reseed guard

The public demo recreates all data at about hh:00 UTC. `fixtures/reseed-guard.ts` (globalSetup) delays the start while the UTC clock is between hh:57 and hh:05 (at most 8 minutes), and only when `BASE_URL` points at the public site; against a local copy it does nothing. It checks the clock once, at start: a run admitted at hh:56 that runs slowly can still overlap a reset and then fails in several areas at once; rerun it. For offline unit-only runs, set `RESEED_GUARD=off` to skip the wait.

## Design notes

- Tests that need a logged-in user register their own fictional user; the shared demo accounts are locked.
- Catalog data (product ids, names, prices) is read from the API at run time, because the demo reseeds every hour. Protocol facts such as status codes (`201`, `401`) and fixed rules (quantity limits) are asserted as constants.
- Money is compared in integer cents (`test-data/money.ts`).
- Page Object Model: page objects hold locators and actions, assertions stay in the specs, and the UI specs contain no selectors, navigation or network waits. The shared header (user menu, cart badge, cart link) is one `NavBar` component used by every page.
- The `orderableProducts` fixture picks in-stock, non-eco products, because the suite's own orders use up stock. Checkout buys a different product from the cart tests and asserts the new customer has exactly one invoice.
- Test customers have a fictional street but a real city (Amsterdam): the API rejects an order whose city does not belong to the country, and the site's postcode lookup can finish after the address step is submitted.
- Known-bug tests first assert the exact buggy response, so a different error or a fix shows up as a clear failure instead of being absorbed by `test.fail()`.

## Project layout

```
api/          Toolshop API client, JSON schemas, ajv schema check
fixtures/     custom test fixtures (api, registeredUser, customer, orderableProducts), reseed guard, browser-state helpers
pages/        page objects: Home, Login, Account, Product, Cart, Checkout; components/NavBar
test-data/    fictional user builder, money helpers
tests/        specs in api/, e2e/, ui/, unit/
docs/         report screenshot
```

## Limitations

- Chromium only, 2 workers, one order per run, no performance tests.
- Each run leaves about 10 fictional users and one order on the demo; customers cannot delete accounts, and the hourly reset removes them.
- Observations from testing the site, not asserted by any test:
  - the cart's remove button has no accessible name;
  - repeated adds can push a cart line past 99;
  - the API accepts an out-of-stock product into a cart.

## CI

`.github/workflows/tests.yml` runs `npm run typecheck`, `npm run lint` and `npm run test:ci` (API and unit tests) on pushes to `main`, pull requests and manual runs, then uploads the HTML report as an artifact (kept 7 days). Runs share one concurrency group, so two runs never hit the demo at the same time.

The UI and end-to-end tests run locally only. In the first CI run, the demo site's Cloudflare protection answered page loads from the GitHub-hosted runner with `403` and the header `cf-mitigated: challenge`, while API calls from the same runner succeeded. A browser test cannot pass that challenge, and working around bot protection is not something this project does. Run `npm test` locally for the full suite.

CI run on 2026-12-01 after this change: passed (43 API and unit tests).

## Licence

MIT, see [LICENSE](LICENSE). This licence covers the test code only; the Toolshop application under test is not part of this repo and has its own licence.
