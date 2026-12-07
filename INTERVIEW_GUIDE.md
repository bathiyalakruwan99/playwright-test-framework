# Interview guide

## 1. What does this project test?

The Toolshop suite covers authentication, catalog, cart and checkout across the UI and API. The local shipment
demo exercises role permissions, tenant isolation and state transitions, with two BDD scenarios that cover dispatch
through delivery and a viewer denied access to shipment creation.

[Toolshop coverage](README.md#what-it-tests) &middot; [Shipment rules](demo-app/PERMISSIONS.md) &middot;
[BDD scenarios](features/dispatch.feature)

## 2. How do you keep Toolshop tests repeatable on shared data?

Fixtures register fresh users when a test needs an account and pick in-stock, non-eco products for cart and checkout
tests that use the orderable-products fixture. A startup guard waits out the hourly reset window from hh:57 to
hh:05 UTC when either URL targets hosted Toolshop. Unit tests pin the window boundaries and midnight rollover.

[Toolshop fixtures](fixtures/test.ts#L25-L53) &middot;
[Startup guard](fixtures/reseed-guard.ts#L6-L35) &middot;
[Guard unit tests](tests/unit/reseed-guard.spec.ts)

## 3. What is the trickiest shipment workflow rule?

A shipment reaches `DELIVERED` when the last of three ordered journey tasks is completed in `IN_TRANSIT`.
A direct status update to `DELIVERED` returns 409, and an out-of-order task returns `TASK_OUT_OF_ORDER`.
The transition spec checks every pair of documented statuses and verifies that rejected updates preserve the shipment.

[Workflow contract](demo-app/PERMISSIONS.md#workflow) &middot;
[Workflow implementation](demo-app/src/workflow.ts#L78-L93) &middot;
[Transition matrix tests](tests/demo/transitions.spec.ts) &middot;
[Store unit tests](demo-app/unit/store.test.ts#L34-L66)

## 4. How do you test role permissions and tenant isolation?

The RBAC spec runs every role and action combination through both the API and the browser. The isolation spec checks
both tenants and all three roles, including admins, for tenant-scoped lists and matching 404s on foreign and unknown
shipment IDs. It also verifies that attempted cross-tenant writes leave the foreign shipment intact.

[Permission matrix](demo-app/PERMISSIONS.md#L7-L17) &middot; [RBAC tests](tests/demo/rbac.spec.ts) &middot;
[Isolation tests](tests/demo/isolation.spec.ts)

## 5. How do you decide what a correct result looks like?

Toolshop catalog tests compare browser results with live API data, and price-sort tests also check the order
independently. API contract tests validate response bodies against hand-written JSON schemas with Ajv.
Shipment transition tests use expected results transcribed from the documented workflow independently of the app code.

[Catalog parity](tests/ui/catalog.spec.ts#L16-L63) &middot; [Contract tests](tests/api/contract.spec.ts) &middot;
[Schema validation](api/schema-check.ts) &middot; [Transition expectations](tests/demo/transitions.spec.ts#L4-L26)

## 6. How do known bugs appear in a passing run?

The invalid cart quantity test checks the observed 404 before asserting the documented 422. The unknown sort column
test checks the observed 500 before asserting a status below 500. Both check the exact response body before calling
`test.fail()`, so the expected assertion failure counts as passing and a changed response fails the earlier check.

[Invalid quantity test](tests/api/cart.spec.ts#L93-L108) &middot;
[Unknown sort column test](tests/api/errors.spec.ts#L49-L62)

## 7. How do you run the suites and open the report?

Use Node 22.13 or later, run `npm ci`, and install Chromium with `npx playwright install chromium`.
Run `npm test` for Toolshop and `npm run report` to open the HTML report. Run `npm run test:demo` for the local
shipment Playwright suite and `npm run demo:unit` for the shipment unit tests.

[Setup steps](README.md#quick-start) &middot; [Package scripts](package.json#L6-L22) &middot;
[Projects and reporters](playwright.config.ts#L16-L41)

## 8. What runs in CI, and why do Toolshop browser tests stay local?

CI runs Toolshop API and unit tests plus the local shipment demo's Playwright and unit suites. Toolshop UI and
end-to-end tests run locally because the hosted site challenged browser requests from GitHub-hosted runners with a
403, while API requests from those runners succeeded.

[CI workflow](.github/workflows/tests.yml#L18-L62) &middot; [Toolshop runner behavior](README.md#ci)

## 9. What are the current limits?

Browser coverage is Chromium only, the Toolshop checkout test places one order per run, and performance testing is
outside the suite's scope. The reset guard checks the clock at startup, so a long run can still cross a reset.
Shipment sessions and records live in memory and disappear when the server stops.

[Documented limits](README.md#limitations) &middot; [Runner configuration](playwright.config.ts) &middot;
[Reset guard](fixtures/reseed-guard.ts#L32-L38) &middot; [Demo storage](demo-app/PERMISSIONS.md#L3-L5)

## 10. What would you test next?

I would turn the documented observation that repeated adds can push a Toolshop cart line past 99 into a regression
test. The existing boundary tests cover quantities 0, 1, 99 and 100 in individual requests, so I would add a case
that checks the resulting quantity after repeated adds to the same cart line.

[Existing cart boundaries](tests/api/cart.spec.ts#L54-L91) &middot; [Documented observation](README.md#limitations)
