import { expect } from '@playwright/test';
import { Then, When } from '../tests/fixtures/test.fixture';
import { DEMO_LEVERAGE } from '../src/data/account';
import { TOLERANCE } from '../config/tolerances';

const CENT = TOLERANCE.accountCent;

When('the user opens the account summary', async ({ shell }) => {
  await shell.openAccountSummary();
});

When('the user opens My Account', async ({ shell }) => {
  await shell.openMyAccount();
});

Then('equity equals balance plus profit and loss', async ({ shell }) => {
  const equity = await shell.accountValue('equity');
  const balance = await shell.accountValue('balance');
  const profitLoss = await shell.accountValue('profit-loss');
  expect(Math.abs(equity - (balance + profitLoss)), 'Equity must equal balance plus profit/loss').toBeLessThan(CENT);
});

Then('free margin equals equity minus margin used', async ({ shell }) => {
  const equity = await shell.accountValue('equity');
  const margin = await shell.accountValue('margin');
  const freeMargin = await shell.accountValue('free-margin');
  expect(Math.abs(freeMargin - (equity - margin)), 'Free margin must equal equity minus margin used').toBeLessThan(CENT);
});

Then('My Account lists the demo account with its leverage', async ({ shell, credentials }) => {
  await expect(shell.myAccountModal).toContainText(`${credentials.accountId} (${DEMO_LEVERAGE})`);
  await expect(shell.myAccountModal).toContainText('DEMO');
});

Then('the account information shows the demo account ID', async ({ assetsPage, credentials }) => {
  await expect(assetsPage.accountId).toHaveText(credentials.accountId);
});

Then('the account information shows the demo leverage', async ({ assetsPage }) => {
  await expect(assetsPage.leverage).toHaveText(DEMO_LEVERAGE);
});
