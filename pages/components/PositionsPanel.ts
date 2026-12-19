import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';
import { parseNumber } from '../../src/utils/math';
import { lookup } from '../../src/utils/lookup';

const TAB_IDS: Record<string, string> = {
  'Open Positions': 'open-positions',
  'Pending Orders': 'pending-orders',
  'Positions History': 'history-positions-history',
  'Orders & Deals': 'history-orders-and-deals',
};

export class PositionsPanel extends BasePage {
  readonly columnHeaders = this.page.getByRole('columnheader');
  readonly summaryDeposit = this.page.getByTestId('asset-summary-deposit');
  readonly summaryWithdrawal = this.page.getByTestId('asset-summary-withdrawal');
  readonly historyRows = this.page.getByTestId('asset-history-position-list-item');

  async open(tabName: string): Promise<void> {
    await this.page.getByTestId(`tab-asset-order-type-${lookup(TAB_IDS, tabName, 'records tab')}`).click();
  }

  async columnTitles(): Promise<string[]> {
    return (await this.columnHeaders.allInnerTexts()).map((title) => title.trim()).filter(Boolean);
  }

  async balanceRecordsTotal(): Promise<number> {
    const rows = this.historyRows.filter({ hasText: 'BALANCE' });
    await expect(rows.first()).toBeVisible();
    const amounts = await rows.getByTestId('asset-history-column-profit').allInnerTexts();
    return amounts.reduce((sum, text) => sum + parseNumber(text), 0);
  }

  async summaryAmount(summary: 'deposit' | 'withdrawal'): Promise<number> {
    return this.numberWhenReady(summary === 'deposit' ? this.summaryDeposit : this.summaryWithdrawal);
  }
}
