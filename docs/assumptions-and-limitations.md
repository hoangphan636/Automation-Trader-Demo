# Assumptions and limitations

## Assumptions

1. **Dedicated account.** The demo account is used only by this suite. No one else changes its balance, positions or orders. Scenarios tagged `@flat-account` and the funding reconciliation rely on this.
2. **Server time is GMT +0200.** It matches the trading-hours display in the Specification tab. The suite reads the server clock from the page header instead of using the local machine clock.
3. **Margin conventions come from live values.** Contract size, leverage and margin formulas in `src/data/instruments.ts` were derived from the demo, not from a vendor document.
4. **Demo data can be edited by others.** For example, the EURUSD description ends with "test". Descriptions are matched with `toContainText`, and prices and schedules are never hardcoded.
5. **One shared session.** Login runs once and is reused through `storageState`. The login-form scenarios run last in their own project so they cannot invalidate that session.
6. **Credentials come from `.env` or CI secrets.** They are never stored in the repository.

## Market closure

- The demo runs the real trading calendar. On weekends, and outside each symbol's sessions, the order button is disabled and reads **MARKET CLOSED** for Market, Limit and Stop Limit orders.
- Quotes, volume, units, margin and Stop Loss / Take Profit figures still calculate while the market is closed. The suite covers everything that does not need an executed order.
- Sessions differ per symbol and per day (for example UKOIL Thursday 00:00-12:45, AUDCAD Tuesday only). The `@market-hours` scenarios read the schedule from the page and compare it with the server clock, so the result is correct on any day.
- To run the blocked scenarios, use a weekday when the button is enabled. First slot: Monday after 01:00 server time for FX and metals, after 03:05 for UKOIL.

## Limitations of the demo environment

| Limitation | Effect |
|---|---|
| Markets closed during recon and the recorded run (Saturday) | No order could be submitted, so open position, modify, partial close, close, bulk close and order-status-across-records are not automated |
| **Bulk Close** does not open with zero positions | Its options could not be inspected or grounded |
| No One-Click Trading control found in the ticket, chart toolbar, Settings or Market Display Settings | Scope item 2 is not automated. It may be gated or appear only while trading is open |
| Single shared account | Parallelism is limited to 2 workers. At 6 to 8 workers, 1-4 of roughly 100-200 runs failed |
| Volume field occasionally loses its value under load | `OrderTicket.enterVolume` retries with `toPass` |
| Order type Stop was not grounded | Only Market, Limit and Stop Limit are covered in the ticket scenarios. Pending-order expiry covers Limit, Stop and Stop Limit |
| Stop Loss / Take Profit minimum-distance validation not asserted | It depends on per-symbol minimum stop distance (EURUSD 50, GBPUSD 30, USDJPY 30), and no rejection locator was grounded |
| Demo defects recorded, not asserted | See [test-data-and-environment.md](test-data-and-environment.md#4-observations-worth-a-defect-review). The intended business rules are not documented |
| Chromium only | Other browsers and mobile viewports are not exercised |
| Demo data is not isolated | The account balance, history and symbol data are shared and can change without notice |

## Not in scope

Performance, load, accessibility, security testing, Copy Trade, Signal, News, Calendar and Learn pages (navigation to them is checked, content is not).
