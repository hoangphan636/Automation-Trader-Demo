# Functional scope coverage

Status on Saturday 2026-12-19 (server time 04:10-05:20, GMT +0200). All 36 listed instruments were scanned: every one showed a disabled **MARKET CLOSED** order button, so no order could be submitted.

| # | Scope item | Automated now (runs while the market is closed) | Blocked until the market opens |
|---|---|---|---|
| 1 | Buy/Sell market orders with Stop Loss and Take Profit | `stop-loss-take-profit.feature`: BUY and SELL, 5 instruments. SL/TP price follows the quote and entered points, potential loss/gain equal price distance x units, Risk:Reward = gain / loss | Submit the order, confirmation dialog, resulting position carries the SL/TP |
| 2 | Market orders with One-Click Trading | none | No One-Click control found in the ticket, chart toolbar, Settings menu or Market Display Settings (text and `data-testid` search). It may be gated or appear only while trading is open |
| 3 | Pending orders, order types and expiry | `pending-orders.feature`: Limit, Stop and Stop Limit offer Good Till Canceled, Good Till Day, Specified Date and Time, Specified Date. `order-ticket.feature`: fill policy and expiry per order type | Place, edit, delete a pending order; expiry date picker; trigger and fill |
| 4 | View, modify, partially close, close positions | `trading-records.feature`: Open Positions and Pending Orders columns (including Edit, Close, Delete) and empty states | Modify SL/TP, partial close, full close, P/L and margin updates |
| 5 | Bulk close / delete | none | The **Bulk Close** control does not open with zero positions, so its options could not be grounded |
| 6 | Transactions, notifications, order history | `trading-records.feature`: Positions History and Orders & Deals columns, empty states, notification tabs (Positions, System, Information), initial BALANCE record equals net deposits | New order, fill and close entries in history and notifications |
| 7 | Order details and status across records | Funding reconciliation across History summary and BALANCE rows; account summary identities in `account-summary.feature` | Same order number and status across Open Positions, History, Orders & Deals and notifications |

## Backlog: scenarios to add when the market is open

Ground the confirmation dialog, order-number and status locators first (Playwright MCP snapshot, `data-testid` inventory), then add steps. Suggested scenarios, tagged `@market-open`:

```gherkin
Scenario Outline: Market order with stop loss and take profit opens a position
  When the user places a "<side>" market order for "<lots>" lots of "<symbol>" with stop loss "<sl>" and take profit "<tp>" points
  Then an open position for "<symbol>" shows the same side, volume, stop loss and take profit

Scenario Outline: Pending order is created, edited and deleted
  When the user places a "<orderType>" order for "<symbol>" expiring "<expiry>"
  Then the pending orders list shows the order with that expiry
  When the user edits the pending order price
  And the user deletes the pending order
  Then the pending orders list is empty

Scenario: Partial close then full close
  Given an open position of "0.2" lots
  When the user closes "0.1" lots
  Then the position shows "0.1" lots and history records the closed part
  When the user closes the remaining position
  Then history and Orders & Deals show the same order number and a closed state

Scenario: Bulk close and bulk delete
  Given three open positions and two pending orders
  When the user bulk closes positions
  And the user bulk deletes pending orders
  Then both lists are empty and every order appears in history
```

Guard each one with a market-state check (the order button must not read "MARKET CLOSED") and clean up every order it creates, because the empty-state scenarios tagged `@flat-account` assume a flat account.

## Operating notes

- Run with `workers: 2` (set in `playwright.config.ts`). At 6 to 8 workers on the single shared demo account, 1-4 of about 100-200 runs failed with the ticket losing its input or the page not loading; at 2 workers a full run passed.
- The volume field occasionally loses its value under load; `OrderTicket.enterVolume` retries with `toPass`.
