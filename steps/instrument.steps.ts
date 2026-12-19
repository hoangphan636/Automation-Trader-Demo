import { expect } from '@playwright/test';
import { Then, When } from '../tests/fixtures/test.fixture';
import { instrument } from '../src/data/instruments';
import { TRADING_WEEKDAYS, isMarketOpen } from '../src/utils/market-hours';
import { pollAssertion } from '../src/utils/poll';

When('the user selects the instrument {string}', async ({ tradePage }, symbol: string) => {
  await tradePage.selectInstrument(symbol);
});

When('the user filters the watchlist by {string}', async ({ tradePage }, category: string) => {
  await tradePage.filterWatchlist(category);
});

Then('every listed instrument is tagged {string}', async ({ tradePage }, tag: string) => {
  const tags = tradePage.watchlistTags;
  await expect(tags.first()).toBeVisible();
  await pollAssertion(async () => [...new Set(await tags.allInnerTexts())], `Watchlist tags should only contain "${tag}"`).toEqual([tag]);
});

Then('the specification matches the catalogue entry for {string}', async ({ tradePage }, symbol: string) => {
  const expected = instrument(symbol);
  const spec = tradePage.specification;
  await spec.show();
  await expect(spec.value('symbol')).toHaveText(symbol);
  await expect(spec.value('description')).toContainText(expected.descriptionIncludes);
  const fields: Array<[string, string]> = [
    ['min-lot-size', expected.minVolume],
    ['max-lot-size', expected.maxVolume],
    ['lot-size-step', expected.volumeStep],
    ['contract-size', expected.contractSize],
  ];
  for (const [key, value] of fields) {
    await expect(spec.value(key)).toHaveText(value);
  }
});

Then('the trading hours are listed for weekdays only in {string}', async ({ tradePage }, timeZone: string) => {
  const spec = tradePage.specification;
  await spec.show();
  await expect(spec.timeDisplay).toHaveText(timeZone);
  const sessions = await spec.tradingSessions();
  expect(
    sessions.map((s) => s.weekday),
    'Weekend days must have no trading session',
  ).toEqual(TRADING_WEEKDAYS);
});

Then('the order button state matches the trading hours of the instrument', async ({ tradePage }) => {
  const { specification, ticket, shell } = tradePage;
  await specification.show();
  const sessions = await specification.tradingSessions();
  await ticket.show();
  await pollAssertion(
    async () => {
      const open = isMarketOpen(sessions, await shell.serverClock());
      const closedLabel = /market closed/i.test(await ticket.orderButton.innerText());
      return closedLabel === !open;
    },
    'Order button must show "Market Closed" exactly when the server time is outside every trading session',
  ).toBe(true);
});
