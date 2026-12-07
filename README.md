# Playwright tests for Toolshop

Playwright and TypeScript tests for [Toolshop](https://practicesoftwaretesting.com), a public demo shop for practising
test automation, and its API at https://api.practicesoftwaretesting.com.

**56 Toolshop tests in 14 files** — unit 5, API 38, UI 11, end-to-end 2.
Last local full run: 56 passed in 1.2 min (2026-12-04), including 2 expected failures for known Toolshop bugs.

The repo also includes a local shipment demo app that covers role-based access control (RBAC), tenant isolation,
shipment state transitions, and BDD dispatch scenarios.

| Local demo suite | Command | Last local run (2026-12-04) |
| --- | --- | --- |
| Playwright | `npm run test:demo` | 107 passed |
| Unit | `npm run demo:unit` | 32 passed |

## Screenshots

![Playwright HTML report for the Toolshop suite](docs/screenshots/playwright-report.png)

The HTML report from `npm test`, opened with `npm run report`, shows all 56 Toolshop tests counted as passed.

## Why

A practice site is easy to test once and hard to test repeatably. Toolshop recreates all of its data every hour, its
shared demo accounts are locked, and stock runs out as orders are placed. Tests register their own users when needed,
read changing catalog values from the API at run time, and check behaviour through the UI, the API, or both.

## What it tests

| Area | Tests | What is checked |
| --- | --- | --- |
| auth | 10 | UI login (valid, wrong password, empty form); API register, login, users/me; errors 401, 409 and 422 |
| catalog | 13 | Search, price and name sort, price range, and category filter with live UI/API checks |
| cart | 8 | UI guest-cart quantities and totals; API create/add/update/remove; quantity boundaries 0, 1, 99, 100 |
| checkout | 1 | One cash-on-delivery order per run; API invoice checks for lines, unit price and totals |
| hybrid | 1 | API-built cart checked in the UI by setting the login token and cart ID in browser storage |
| API contract | 18 | Hand-written JSON schemas checked with ajv; error responses (401, 404, 422); paging edge cases |
| unit | 5 | The reseed guard's wait window and its on/off switch |

## Known bugs found

The tests check the known status and response body before calling `test.fail()`. Playwright then expects the contract
assertion to fail and counts that outcome as passed. A fix or a different error fails the earlier response check.

- TS-001: [rejects an invalid quantity with 422 as documented](tests/api/cart.spec.ts).
  `POST /carts/{id}` with quantity 0 returns 404. A separate boundary test also exercises quantity 100.
- TS-002: [rejects an unknown sort column without a server error](tests/api/errors.spec.ts).
  `GET /products?sort=bogus,asc` returns 500.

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

The public demo recreates all data at about hh:00 UTC. The global setup in `fixtures/reseed-guard.ts` delays the start
from hh:57 until hh:05 UTC when either `BASE_URL` or `API_URL` points at Toolshop's hosted demo. The wait is at most
8 minutes. The guard checks the clock once at startup, so a slow run that starts at hh:56 can still overlap a reset
and fail in several areas at once. For offline unit-only runs, set `RESEED_GUARD=off` to skip the wait.

## Design notes

- Tests that need a logged-in user register their own fictional user; the shared demo accounts are locked.
- The tests read catalog data (product IDs, names, prices) from the API at run time because the demo reseeds every hour.
  They assert protocol facts such as status codes (`201`, `401`) and fixed rules such as quantity limits as constants.
- Money is compared in integer cents (`test-data/money.ts`).
- Page objects hold locators, navigation, actions and network waits. Assertions stay in the specs. The shared header
  (user menu, cart badge, cart link) lives in a shared `NavBar` component.
- The `orderableProducts` fixture picks in-stock, non-eco products. Orders use up stock, and eco discounts would change
  the expected totals. Checkout buys a different product from the cart tests and verifies exactly one customer invoice.
- Test customers use a fictional street in Amsterdam. The API requires a city in the selected country, and the site's
  postcode lookup can finish after the address step is submitted.

## Demo app suites (local, no internet)

`demo-app/` is a small shipments app the tests start themselves (port 4179). It has two fictional tenants
(`acme-freight`, `blue-river-logistics`) and three roles (`admin`, `dispatcher`, `viewer`).
[The shipment permissions and workflow](demo-app/PERMISSIONS.md) define the expected results.

| Suite | What it proves |
|---|---|
| `tests/demo/rbac.spec.ts` | every role x action, allowed and denied, through the UI and the API (403 `FORBIDDEN`) |
| `tests/demo/isolation.spec.ts` | Tenant-scoped lists and 404 `NOT_FOUND` for foreign IDs in the API and direct URLs |
| `tests/demo/transitions.spec.ts` | Allowed transitions succeed and rejected transitions preserve shipment state |
| `features/dispatch.feature` (BDD) | Create, assign and deliver a shipment, plus the permission-denied path |

```
npm run demo:unit    # 32 unit tests of the demo app
npm run test:demo    # generates the BDD specs, starts the app, runs the demo project
npm run demo:classify
```

The demo project writes `test-results/demo-results.json` (Playwright JSON, readable by qa-release-reporter).
`scripts/classify-failures.mjs` labels each failure as product, test or environment in `test-results/classified.json`.
The `postinstall` script installs `playwright-bdd` inside `demo-app/` with `--legacy-peer-deps` because its peer range
does not yet include this repo's pinned Playwright version.

## Project layout

```
demo-app/     local shipments app with tenants, roles and a status workflow (see PERMISSIONS.md)
features/     Gherkin features for the demo app (BDD)
api/          Toolshop API client, JSON schemas, ajv schema check
fixtures/     API, user and product fixtures, reseed guard, browser-state helpers
pages/        page objects: Home, Login, Account, Product, Cart, Checkout; components/NavBar
test-data/    fictional user builder, money helpers
tests/        specs in api/, demo/, e2e/, ui/, unit/
docs/         report screenshots
```

## Limitations

- Chromium only, 2 workers, one order per run, no performance tests.
- A full Toolshop run leaves about 10 fictional users and one order on the demo. Customers cannot delete accounts,
  so the hourly reset removes them.
- Observations from testing the site, not asserted by any test:
  - the cart's remove button has no accessible name;
  - repeated adds can push a cart line past 99;
  - the API accepts an out-of-stock product into a cart.

## CI

The [CI workflow](.github/workflows/tests.yml) runs Toolshop API and unit tests with `npm run test:ci`, plus typecheck
and lint, on pushes to `main`, pull requests and manual runs. It uploads the HTML report for 7 days and uses one
concurrency group to avoid overlapping runs against Toolshop.

Toolshop UI and end-to-end tests run locally only. In the first CI run, the site's Cloudflare protection answered
page loads from the GitHub-hosted runner with `403` and `cf-mitigated: challenge`. API calls from the same runner
succeeded. Run `npm test` locally for the full Toolshop suite.

CI run on 2026-12-01 after this change: passed (43 API and unit tests).

A separate `demo` job runs the local shipment app's unit and Playwright suites and uploads `demo-results.json`
and `classified.json`.

See the [interview guide](INTERVIEW_GUIDE.md) for examples from the tests and implementation.

## My role and AI assistance

I defined what the Toolshop and shipment suites should check, including cart boundaries and shipment permissions.
I specified the expected results and the tests for edge cases such as rejected status changes and cross-tenant requests.
Claude Code and Codex CLI wrote much of the code, tests and documentation with me.
I read and reviewed every change and reran its tests before accepting it.

## Licence

The test code uses the MIT licence. The Toolshop application lives outside this repo and has its own licence.
See [LICENSE](LICENSE).
