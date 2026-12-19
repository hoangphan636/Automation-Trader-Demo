import { Locator, Page, expect } from '@playwright/test';
import { routeRegex } from '../config/routes';
import { TimeoutManager } from '../config/timeout.manager';
import { parseNumber } from '../src/utils/math';

export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  protected async numberOf(locator: Locator, source: 'text' | 'value' = 'text'): Promise<number> {
    return parseNumber(source === 'value' ? await locator.inputValue() : await locator.innerText());
  }

  protected async numberWhenReady(locator: Locator): Promise<number> {
    await expect(locator).toHaveText(/\d/);
    return this.numberOf(locator);
  }

  async expectRoute(route: string): Promise<void> {
    await expect(this.page).toHaveURL(routeRegex(route), { timeout: TimeoutManager.get('navigation') });
  }

  exactText(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }

  protected async openRoute(route: string, ...ready: Locator[]): Promise<void> {
    await this.page.goto(route);
    for (const locator of ready) {
      await expect(locator).toBeVisible();
    }
  }

  protected async showTab(tab: Locator, ready: Locator): Promise<void> {
    await tab.click();
    await expect(ready).toBeVisible();
  }
}
