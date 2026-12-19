<div align="center">

# AQX Trader Automation

**Behavior-driven end-to-end testing for the AQX Trader web platform.**
Readable by business analysts. Reliable enough for CI. Safe to run at any hour, market open or closed.

![Playwright](https://img.shields.io/badge/Playwright-1.64.1-2EAD33?logo=playwright&logoColor=white)
![BDD](https://img.shields.io/badge/BDD-playwright--bdd%209.2.1-23D96C)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Pattern](https://img.shields.io/badge/Pattern-Page%20Object%20Model-blueviolet)

</div>

---

## Why this suite

| You get | How |
|---|---|
| **Tests the business can read** | Declarative Gherkin: one behavior per scenario, no selectors or URLs in `.feature` files |
| **Fast runs** | One login per run, reused through `storageState`; no repeated sign-in |
| **Stable results** | Web-first assertions, no fixed sleeps, environment-aware timeouts |
| **Runs any day of the week** | `@market-hours` checks the order button against the symbol's trading session and the server clock, so weekends and weekdays both pass |
| **Evidence on every failure** | Trace, screenshot and video kept on failure; HTML, JUnit (CI) and Extent reports |
| **Easy to extend** | Thin steps, reusable page objects, one test-data catalogue |

## What it covers

| Area | Feature file |
|---|---|
| Authentication | `features/auth/authentication.feature` |
| Side navigation | `features/navigation/side-navigation.feature` |
| Account summary | `features/account/account-summary.feature` |
| Instrument catalogue | `features/trading/instrument-catalogue.feature` |
| Order ticket | `features/trading/order-ticket.feature` |
| Stop Loss / Take Profit risk figures | `features/trading/stop-loss-take-profit.feature` |
| Pending orders and expiry | `features/trading/pending-orders.feature` |
| Positions, history, notifications | `features/trading/trading-records.feature` |

Several scenarios are `Scenario Outline`s. Run `npx playwright test --list` for the exact executed test count.

Order-execution flows (submit, modify, close, bulk close) need an open market. They are mapped and queued in
[docs/functional-scope-coverage.md](docs/functional-scope-coverage.md), including ready-to-use Gherkin for the backlog.

## Quick start

Requirements: Node.js 18+ and access to the AQX Trader demo environment.

```bash
npm install
npx playwright install chromium
cp .env.example .env        # then set BASE_URL, TEST_ACCOUNT_ID, TEST_PASSWORD
npm test
```

On Windows, `.\run-all.ps1` creates `.env` from `.env.example` if missing, installs dependencies and runs the suite. Pass `-Grep @smoke` to run a subset.

## Everyday commands

| Goal | Command |
|---|---|
| Full suite | `npm test` |
| Smoke only | `npm run test:smoke` |
| One tag | `npx bddgen && npx playwright test --grep @order-ticket` |
| Generate specs only | `npm run bddgen` |
| Unit tests for shared helpers (offline) | `npx playwright test -c playwright.unit.config.ts` |
| Lint feature files | `npm run lint:features` |
| Type check | `npm run typecheck` |
| Open the HTML report | `npx playwright show-report` |

## Tags

List the tags in use with `grep -rhoE "@[a-z-]+" features | sort -u`.

`@flat-account` assumes no open positions or pending orders on the account.

## Architecture

```
features/   Gherkin scenarios (business language)
   |
steps/      Thin step definitions (call page objects only)
   |
pages/      Page objects: BasePage, LoginPage, AppShell, TradePage, AssetsPage
            components: OrderTicket, SpecificationPanel, PositionsPanel
   |
tests/      Fixtures, Given/When/Then/AfterStep exports, auth setup, unit tests for shared helpers
src/        Instrument catalogue, shared utils (math, lookup, poll, table, trade-math), custom reporter
config/     Environment-aware timeouts, credentials, routes, paths, health-check global setup
```

Run order: `setup` (login once) -> `chromium` (all scenarios except `@fresh-session`) -> `chromium-fresh-session` (login-form scenarios with an empty session).

## Environments and timeouts

Set `TEST_ENV` to one of the environments defined in `config/timeout.manager.ts` (default `qa`). Timeouts come from there; nothing is hardcoded in steps or page objects. An unknown value fails fast instead of silently falling back.

## Reports and artifacts

| Artifact | Local | CI |
|---|---|---|
| Console | `list` | `dot` |
| HTML report | `playwright-report/` | yes |
| JUnit XML | no | `results/junit.xml` |
| Extent report | yes | yes |
| Trace, screenshot, video | kept on failure | kept on failure |

Step screenshots in the Extent report follow `STEP_SCREENSHOT_MODE` in `.env`: `every-step` (default), `on-failure` or `off`.

## Stability notes

- Worker count and retries are set in `playwright.config.ts`. The demo uses one shared account, so keep parallelism low; higher values caused sporadic failures.
- Retries apply on CI only.
- Credentials live only in `.env` and `storage-state/`, both git-ignored.

## Documentation

| Document | Contents |
|---|---|
| [docs/functional-scope-coverage.md](docs/functional-scope-coverage.md) | Seven functional scope items, what is automated, what is blocked, backlog |
| [docs/test-data-and-environment.md](docs/test-data-and-environment.md) | Instrument selection, market closure handling, assumptions, observations |
| [docs/recon/](docs/recon) | Screenshots captured during application reconnaissance |

## Roadmap

The backlog of scenarios that need an open market is in [docs/functional-scope-coverage.md](docs/functional-scope-coverage.md).
