import { expect } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { Then, When } from '../tests/fixtures/test.fixture';
import { TOLERANCE } from '../config/tolerances';
import { instrument } from '../src/data/instruments';
import { relativeError } from '../src/utils/math';
import { pollAssertion } from '../src/utils/poll';
import { firstColumn } from '../src/utils/table';
import { expectedMargin } from '../src/utils/trade-math';

const MARGIN_TOLERANCE = TOLERANCE.marginRelative;

When('the user opens the expiry options', async ({ tradePage }) => {
  await tradePage.ticket.openExpiryOptions();
});

Then('the expiry options are:', async ({ tradePage }, table: DataTable) => {
  for (const option of firstColumn(table)) {
    await expect(tradePage.ticket.expiryOption(option)).toBeVisible();
  }
});

When('the user selects the {string} order type', async ({ tradePage }, orderType: string) => {
  await tradePage.ticket.selectOrderType(orderType);
});

When('the user enters a volume of {string} lots', async ({ tradePage }, lots: string) => {
  await tradePage.ticket.enterVolume(lots);
});

Then('the ticket offers the {string} fill policy', async ({ tradePage }, policy: string) => {
  await expect(tradePage.ticket.fillPolicy).toContainText(policy);
});

Then('the expiry field is {word}', async ({ tradePage }, visibility: string) => {
  const expiry = tradePage.ticket.expiry;
  if (visibility === 'shown') {
    await expect(expiry).toBeVisible();
  } else {
    await expect(expiry).toHaveCount(0);
  }
});

Then('the ticket requires at least the minimum volume of {string}', async ({ tradePage }, symbol: string) => {
  await expect(tradePage.ticket.exactText(`Minimum volume is ${instrument(symbol).minVolume}.`)).toBeVisible();
});

Then('the ticket converts {string} lots to units using the contract size of {string}', async ({ tradePage }, lots: string, symbol: string) => {
  const contractSize = Number(instrument(symbol).contractSize);
  await expect(tradePage.ticket.units).toHaveText(String(Math.round(Number(lots) * contractSize * 1e6) / 1e6));
});

Then('the estimated margin for {string} lots follows the leverage of {string}', async ({ tradePage }, lots: string, symbol: string) => {
  const { ticket } = tradePage;
  const { contractSize, marginBasis, leverage } = instrument(symbol);
  const units = Number(lots) * Number(contractSize);
  await pollAssertion(
    async () => relativeError(await ticket.estimatedMargin(), expectedMargin(marginBasis, units, await ticket.askPrice(), leverage)),
    `Estimated margin for ${symbol} must match units / leverage (1:${leverage})`,
  ).toBeLessThan(MARGIN_TOLERANCE);
});
