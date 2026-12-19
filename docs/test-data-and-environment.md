# Test data and environment notes: AQX Trader demo

Recon date: Saturday 2026-12-19 (platform server time 04:35, GMT +0200). Target: `https://aqxtrader.aquariux.com`. Evidence screenshots: `docs/recon/`.

## 1. Environment

| Item | Observed value |
|---|---|
| Login | `/web/login`, fields "Account ID" and "Password", **Log In** stays disabled until both are filled |
| Account | Demo, Phan Hoang, ID in `TEST_ACCOUNT_ID`, leverage 1:100, balance 1,000,000.00 USD, no open positions |
| Server clock | Shown in the header as `Server Time : YYYY-MM-DD HH:mm:ss`, same zone as the trading hours (GMT +0200) |
| Routes | `/web/trade`, `/markets`, `/assets`, `/signal`, `/news`, `/calendar`, `/education` (Learn), `/copy-trade` |
| Selectors | The app exposes stable `data-testid` attributes (`symbol-input-search`, `trade-*`, `specification-*`, `account-info-*`), so the page objects use `getByTestId` |
| Credentials | Never stored in the repo. Provide `TEST_ACCOUNT_ID` and `TEST_PASSWORD` through `.env` (git-ignored) or CI secrets |

## 2. Selected instruments and test data

Chosen to cover each asset class and each margin/contract-size convention with the fewest rows. Source of truth, including volume limits, contract size and leverage per symbol: `src/data/instruments.ts`. Covered: two Forex majors (EURUSD, GBPUSD), one USD-base pair (USDJPY, margin = units / leverage), Gold, Silver (the only symbol with 1:50 leverage) and Brent oil. Every other symbol uses margin = units x ask / leverage.

Volume test values: below-minimum (`0.001` for FX, `0.05` for metals and oil) to trigger the "Minimum volume is N." message, and valid sizes (`0.05`, `0.1`, `0.2`, `1` lots) for unit and margin checks. Order types available in the ticket: Market, Limit, Stop, Stop Limit. Only Market, Limit and Stop Limit are covered by the suite; Stop was not grounded.

Things deliberately **not** hardcoded: prices (they tick), trading-hours schedules (they differ per symbol and look like edited demo data), and the server date.

## 3. Market closure, limitations and assumptions

**Market closure (verified).**
- Recon ran on a Saturday. Every inspected instrument lists sessions for Monday to Friday only, so all markets were closed.
- With the market closed the ticket action button reads **MARKET CLOSED** and is disabled for Market, Limit and Stop Limit order types. BUY/SELL quotes, volume, units, margin and trade-details figures still calculate.
- Schedules seen in the Specification tab (GMT +0200): EURUSD Mon-Fri 00:00-24:00; XAUUSD and XAGUSD Mon-Fri 01:00-24:00; UKOIL Mon 03:05-24:00, Tue 00:00-24:00, Wed 03:05-24:00, Thu 00:00-12:45, Fri 03:05-24:00; AUDCAD Tue 00:00-13:25. Sessions can differ per symbol and per day, so the suite reads the schedule from the page and compares it with the server clock.

**Not automated because the market was closed.** The full list is the "Blocked until the market opens" column in [functional-scope-coverage.md](functional-scope-coverage.md). Extra notes from recon (unverified, no locators grounded):
- Stop Loss / Take Profit validation depends on the minimum stop distance (EURUSD 50, GBPUSD 30, USDJPY 30).
- Run the blocked scenarios on a weekday when the order button is enabled. Suggested first slot: Monday after 01:00 server time for FX and metals, after 03:05 for UKOIL.

**Assumptions.**
1. The demo account is dedicated to this suite; no other user changes balance or positions (the reconciliation checks assume a flat account).
2. Server time is GMT +0200, matching the trading-hours display.
3. Margin conventions in the table above were derived from live values, not from a vendor document.
4. The shared demo data can be edited by others (for example the EURUSD description ends with "test"), so descriptions are matched with `toContainText`.
5. One stored session is shared by all tests; the login-form scenarios run last in their own project so they cannot invalidate it.

## 4. Observations worth a defect review

| # | Observation | Evidence |
|---|---|---|
| 1 | EURUSD volume `101` (max 100) produces no validation message and shows an est. margin of 106,684.00 | Live probe, lots mode |
| 2 | Console errors on page load: `Portal Error: PortalRoot not found`, `Permissions policy violation: unload`, HTTP 400 on `/api/trade/copy/userinfo` | Playwright MCP console log from recon |

These are recorded, not asserted, because the intended business rule is not documented.
