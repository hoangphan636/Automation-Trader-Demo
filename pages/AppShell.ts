import { expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { ServerClock, parseServerClock } from '../src/utils/market-hours';
import { lookup } from '../src/utils/lookup';

const NAV_SLUGS: Record<string, string> = {
  Trade: 'trade',
  Markets: 'markets',
  Assets: 'assets',
  Signal: 'signal',
  News: 'news',
  Calendar: 'calendar',
  Learn: 'education',
  'Copy Trade': 'copy-trade',
};

const NOTIFICATION_TAB_IDS: Record<string, string> = { Positions: 'order', System: 'system', Information: 'information' };

export type AccountField = 'equity' | 'profit-loss' | 'free-margin' | 'margin-level' | 'balance' | 'margin';

export class AppShell extends BasePage {
  readonly searchInput = this.page.getByTestId('symbol-input-search');
  readonly searchResults = this.page.getByTestId('symbol-dropdown-result');
  readonly serverTime = this.page.getByText(/^Server Time\s*:/);
  readonly accountSummaryToggle = this.page.getByTestId('account-info');
  readonly accountSummaryDropdown = this.page.getByTestId('account-info-dropdown');
  readonly accountChip = this.page.getByTestId('account-type-tag').first();
  readonly myAccountModal = this.page.getByTestId('header-account-switcher-modal');
  readonly notificationBell = this.page.getByTestId('notification-selector');
  readonly notificationPanel = this.page.getByTestId('notification-dropdown-result');

  notificationTab(name: string) {
    return this.page.getByTestId(`tab-notification-type-${lookup(NOTIFICATION_TAB_IDS, name, 'notification tab')}`);
  }

  async openNotifications(): Promise<void> {
    await this.showTab(this.notificationBell, this.notificationPanel);
  }

  navItem(label: string) {
    return this.page.getByTestId(`side-bar-option-${lookup(NAV_SLUGS, label, 'navigation item')}`);
  }

  async navigateTo(label: string): Promise<void> {
    await this.navItem(label).click();
  }

  async serverClock(): Promise<ServerClock> {
    return parseServerClock(await this.serverTime.innerText());
  }

  async openAccountSummary(): Promise<void> {
    await this.showTab(this.accountSummaryToggle, this.accountSummaryDropdown);
  }

  async accountValue(field: AccountField): Promise<number> {
    return this.numberWhenReady(this.accountSummaryDropdown.getByTestId(`account-info-${field}-value`));
  }

  async openMyAccount(): Promise<void> {
    await this.showTab(this.accountChip, this.myAccountModal);
  }
}
