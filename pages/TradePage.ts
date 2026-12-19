import { expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { AppShell } from './AppShell';
import { OrderTicket } from './components/OrderTicket';
import { PositionsPanel } from './components/PositionsPanel';
import { SpecificationPanel } from './components/SpecificationPanel';
import { ROUTES } from '../config/routes';
import { lookup } from '../src/utils/lookup';

const SUB_TAB_IDS: Record<string, string> = {
  Forex: 'watchlist-sub-tab-forex',
  Commodities: 'watchlist-sub-tab-commodities',
};

export class TradePage extends BasePage {
  readonly shell = new AppShell(this.page);
  readonly ticket = new OrderTicket(this.page);
  readonly records = new PositionsPanel(this.page);
  readonly specification = new SpecificationPanel(this.page);
  readonly selectedSymbol = this.page.getByTestId('symbol-overview-id');
  readonly watchlistTags = this.page.getByTestId('watchlist-symbol-category-tag');

  async open(): Promise<void> {
    await this.openRoute(ROUTES.trade, this.shell.searchInput, this.ticket.orderTypeDropdown);
  }

  async selectInstrument(symbol: string): Promise<void> {
    await this.shell.searchInput.fill(symbol);
    await this.shell.searchResults.getByText(symbol, { exact: true }).click();
    await expect(this.selectedSymbol).toHaveText(symbol);
  }

  async filterWatchlist(category: string): Promise<void> {
    await this.page.getByTestId(lookup(SUB_TAB_IDS, category, 'watchlist category')).click();
  }
}
