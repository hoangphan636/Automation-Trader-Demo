import { Locator, expect } from '@playwright/test';
import { BasePage } from '../BasePage';
import { isBuy } from '../../src/utils/trade-math';
import { TimeoutManager } from '../../config/timeout.manager';

export class OrderTicket extends BasePage {
  readonly tab = this.page.getByTestId('tab-trade');
  readonly orderTypeDropdown = this.page.getByTestId('trade-dropdown-order-type');
  readonly volumeInput = this.page.getByTestId('trade-input-volume');
  readonly swapToVolume = this.page.getByTestId('trade-swap-to-volume');
  readonly units = this.page.getByTestId('trade-volume-info-min-value');
  readonly fillPolicy = this.page.getByTestId('trade-dropdown-fill-policy');
  readonly expiry = this.page.getByTestId('trade-dropdown-expiry');
  readonly buyPrice = this.page.getByTestId('trade-live-buy-price');
  readonly marginRequired = this.page.getByTestId('trade-details-margin-required');
  readonly orderButton = this.page.getByTestId('trade-button-order');
  readonly buyButton = this.page.getByTestId('trade-button-order-buy');
  readonly sellButton = this.page.getByTestId('trade-button-order-sell');
  readonly sellPrice = this.page.getByTestId('trade-live-sell-price');
  readonly onePointEquals = this.page.getByTestId('trade-one-point-equal-label');
  readonly stopLossPrice = this.page.getByTestId('trade-input-stoploss-price');
  readonly stopLossPoints = this.page.getByTestId('trade-input-stoploss-points');
  readonly takeProfitPrice = this.page.getByTestId('trade-input-takeprofit-price');
  readonly takeProfitPoints = this.page.getByTestId('trade-input-takeprofit-points');
  readonly potentialLoss = this.page.getByTestId('trade-details-potential-loss');
  readonly potentialGain = this.page.getByTestId('trade-details-potential-gain');
  readonly riskReward = this.page.getByTestId('trade-details-risk-reward');

  async openExpiryOptions(): Promise<void> {
    await this.showTab(this.expiry, this.expiry.getByText('Specified Date', { exact: true }).last());
  }

  expiryOption(name: string): Locator {
    return this.expiry.getByText(name, { exact: true }).last();
  }

  async selectSide(side: string): Promise<void> {
    if (side !== 'BUY' && side !== 'SELL') {
      throw new Error(`Unknown side "${side}". Expected BUY or SELL`);
    }
    await (isBuy(side) ? this.buyButton : this.sellButton).click();
  }

  // The ticket re-initialises shortly after the instrument or side changes and can discard the first
  // fill (about 1 run in 3). Each attempt checks the value synchronously so toPass retries the whole fill.
  private async fillConfirmed(input: Locator, value: string): Promise<void> {
    await expect(input).toBeVisible();
    await expect(async () => {
      await input.fill(value);
      await input.blur();
      expect(await input.inputValue(), `The ticket kept "${value}" in the field`).toBe(value);
    }).toPass({ timeout: TimeoutManager.get('assertion') });
  }

  async setRiskLimits(stopLossPoints: string, takeProfitPoints: string): Promise<void> {
    await this.fillConfirmed(this.stopLossPoints, stopLossPoints);
    await this.fillConfirmed(this.takeProfitPoints, takeProfitPoints);
    await expect(this.stopLossPrice).not.toHaveValue('');
    await expect(this.takeProfitPrice).not.toHaveValue('');
  }

  async inputNumber(input: Locator): Promise<number> {
    return this.numberOf(input, 'value');
  }

  async bidPrice(): Promise<number> {
    return this.numberOf(this.sellPrice);
  }

  async pointSize(): Promise<number> {
    return this.numberOf(this.onePointEquals);
  }

  async unitCount(): Promise<number> {
    return this.numberOf(this.units);
  }

  async potentialLossAmount(): Promise<number> {
    return Math.abs(await this.numberOf(this.potentialLoss));
  }

  async potentialGainAmount(): Promise<number> {
    return Math.abs(await this.numberOf(this.potentialGain));
  }

  async riskRewardRatio(): Promise<number> {
    const match = /1\s*:\s*([\d,.]+)/.exec(await this.riskReward.innerText());
    if (!match) {
      throw new Error('Risk:Reward ratio is not displayed as "1 : x"');
    }
    return Number(match[1].replace(/,/g, ''));
  }

  async show(): Promise<void> {
    await this.showTab(this.tab, this.orderTypeDropdown);
  }

  async selectOrderType(orderType: string): Promise<void> {
    await this.orderTypeDropdown.click();
    await this.orderTypeDropdown.getByText(orderType, { exact: true }).last().click();
    await expect(this.orderTypeDropdown).toContainText(orderType);
  }

  async enterVolume(lots: string): Promise<void> {
    await expect(this.volumeInput).toBeVisible();
    if ((await this.swapToVolume.count()) > 0) {
      await this.swapToVolume.click();
      await expect(this.swapToVolume).toHaveCount(0);
    }
    await this.fillConfirmed(this.volumeInput, lots);
  }

  async askPrice(): Promise<number> {
    return this.numberOf(this.buyPrice);
  }

  async estimatedMargin(): Promise<number> {
    return this.numberOf(this.marginRequired);
  }
}
