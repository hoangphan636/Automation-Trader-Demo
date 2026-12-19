# Test results

Execution of the full suite against `https://aqxtrader.aquariux.com` (demo environment).

## 1. Run summary

| Item | Value |
|---|---|
| Date | Saturday 2026-12-19, platform server time about 14:30 (GMT +0200) |
| Market state | Closed (weekend), so every order button reads **MARKET CLOSED** |
| Runner | Playwright 1.64.1, playwright-bdd, Chromium, Node.js 22, Windows |
| Command | `npx playwright test` (2 workers, no retries locally) |
| Duration | 5.5 minutes |
| **Result** | **67 passed, 0 failed, 0 flaky, 0 skipped** |
| Unit tests (shared helpers, offline) | 8 passed (`npx playwright test -c playwright.unit.config.ts`) |
| Type check | `npx tsc --noEmit` exits 0 |

## 2. Results by feature

| Feature | Tests | Pass | Fail |
|---|---|---|---|
| Authentication (`@fresh-session` project) | 4 | 4 | 0 |
| Side navigation | 7 | 7 | 0 |
| Account summary | 3 | 3 | 0 |
| Instrument catalogue | 11 | 11 | 0 |
| Order ticket (incl. `@market-hours`) | 21 | 21 | 0 |
| Stop Loss / Take Profit risk figures | 8 | 8 | 0 |
| Pending orders and expiry | 3 | 3 | 0 |
| Trading records and notifications | 9 | 9 | 0 |
| Login setup (once per run) | 1 | 1 | 0 |
| **Total** | **67** | **67** | **0** |

Scenario Outlines are counted per example row, matching `npx playwright test --list`.

## 3. What the passing tests prove

- **Login and session:** invalid credentials are rejected, Log In stays disabled until both fields are filled, a valid login opens the trade page, and `/web/trade` needs a session.
- **Order ticket:** order types change the available fields and fill policy, a volume below the minimum shows "Minimum volume is N.", lots convert to units with the right contract size, and margin follows leverage (1:100, silver 1:50, USDJPY units / leverage).
- **Stop Loss / Take Profit:** for BUY and SELL on 5 instruments, the SL/TP price follows the quote and the entered points, potential loss and gain equal price distance x units, and Risk:Reward = gain / loss.
- **Pending orders:** Limit, Stop and Stop Limit offer Good Till Canceled, Good Till Day, Specified Date and Time, and Specified Date.
- **Trading records:** Open Positions, Pending Orders, Positions History and Orders & Deals show the expected columns and empty states, notification tabs are present, and the initial BALANCE record equals net deposits.
- **Market closure:** the `@market-hours` scenarios compare the order button with the symbol's session and the server clock. On this Saturday run all 6 examples confirmed the button is disabled with **MARKET CLOSED**. On a weekday inside a session the same scenarios expect an enabled button, so the suite is valid on any day.

## 4. Issues found

No test failed in this run. The suite did record two product observations (details in [test-data-and-environment.md](test-data-and-environment.md#4-observations-worth-a-defect-review)). They are recorded, not asserted, because the intended business rule is not documented.

| # | Severity (suggested) | Observation |
|---|---|---|
| 1 | Medium | EURUSD volume `101` (max 100) shows no validation message and still calculates an estimated margin of 106,684.00 |
| 2 | Low | Console errors on page load: `Portal Error: PortalRoot not found`, `Permissions policy violation: unload`, HTTP 400 on `/api/trade/copy/userinfo` |

Test stability notes:

- With 6 to 8 workers on the single shared demo account, 1-4 of roughly 100-200 runs failed (ticket lost its input, or the page did not load). With 2 workers the full run passes, so `playwright.config.ts` fixes the worker count at 2.
- The volume field sometimes drops its value under load. `OrderTicket.enterVolume` retries with `toPass`, so this does not surface as a failure.

## 5. Not executed (blocked by the closed market)

Order submission, modify, partial and full close, bulk close, and cross-record order status need an open market. Ready-made Gherkin for these is in [functional-scope-coverage.md](functional-scope-coverage.md). One-Click Trading has no visible control in the demo UI.

## 6. Reproduce

```bash
npm install
npx playwright install chromium
cp .env.example .env     # set TEST_ACCOUNT_ID and TEST_PASSWORD
npm test
npx playwright show-report
```

The Extent report with per-step screenshots is written to `playwright-report/extent-report.html`.
