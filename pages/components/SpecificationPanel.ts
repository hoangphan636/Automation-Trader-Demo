import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';
import { TradingSession, parseSession } from '../../src/utils/market-hours';

export class SpecificationPanel extends BasePage {
  readonly tab = this.page.getByTestId('tab-specification');
  readonly sessions = this.page.getByTestId('specification-trading-hours-session');
  readonly timeDisplay = this.page.getByTestId('specification-trading-hours-time-display-value');

  value(key: string) {
    return this.page.getByTestId(`specification-${key}-value`);
  }

  async show(): Promise<void> {
    await this.showTab(this.tab, this.value('symbol'));
  }

  async tradingSessions(): Promise<TradingSession[]> {
    await expect(this.sessions.first()).toBeVisible();
    return (await this.sessions.allInnerTexts()).map(parseSession);
  }
}
