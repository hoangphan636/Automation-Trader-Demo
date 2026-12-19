import { expect } from '@playwright/test';
import { Then, When } from '../tests/fixtures/test.fixture';
import { pollAssertion } from '../src/utils/poll';
import { firstColumn } from '../src/utils/table';
import type { DataTable } from 'playwright-bdd';

When('the user opens the {string} records tab', async ({ tradePage }, tabName: string) => {
  await tradePage.records.open(tabName);
});

Then('the records tab lists the columns:', async ({ tradePage }, table: DataTable) => {
  await pollAssertion(() => tradePage.records.columnTitles(), 'Records tab columns must match').toEqual(firstColumn(table));
});

Then('the records tab states {string}', async ({ tradePage }, message: string) => {
  await expect(tradePage.records.exactText(message)).toBeVisible();
});

Then('the balance records add up to the net deposits', async ({ tradePage }) => {
  const records = tradePage.records;
  await pollAssertion(
    async () => (await records.balanceRecordsTotal()) - ((await records.summaryAmount('deposit')) - (await records.summaryAmount('withdrawal'))),
    'BALANCE history records must equal deposits minus withdrawals',
  ).toBeCloseTo(0, 2);
});

When('the user opens the notifications', async ({ shell }) => {
  await shell.openNotifications();
});

Then('the notification tabs are available:', async ({ shell }, table: DataTable) => {
  for (const tabName of firstColumn(table)) {
    await expect(shell.notificationTab(tabName)).toBeVisible();
  }
});

Then('the notification list states {string}', async ({ shell }, message: string) => {
  await expect(shell.notificationPanel.getByText(message)).toBeVisible();
});
