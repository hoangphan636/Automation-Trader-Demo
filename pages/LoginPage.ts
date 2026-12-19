import { expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { ROUTES } from '../config/routes';

export class LoginPage extends BasePage {
  readonly accountId = this.page.getByPlaceholder('Enter your account ID');
  readonly password = this.page.getByPlaceholder('Enter your password');
  readonly loginButton = this.page.getByRole('button', { name: 'Log In' });

  async open(): Promise<void> {
    await this.openRoute(ROUTES.login, this.accountId);
  }

  async login(accountId: string, password: string): Promise<void> {
    await this.accountId.fill(accountId);
    await this.password.fill(password);
    await expect(this.loginButton).toBeEnabled();
    await this.loginButton.click();
  }

  async expectLoggedIn(): Promise<void> {
    await this.expectRoute(ROUTES.trade);
  }
}
