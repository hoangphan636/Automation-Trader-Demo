import { BasePage } from './BasePage';
import { ROUTES } from '../config/routes';

export class AssetsPage extends BasePage {
  readonly accountId = this.page.getByTestId('asset-account-info-id-value');
  readonly leverage = this.page.getByTestId('asset-account-info-leverage-value');

  async open(): Promise<void> {
    await this.openRoute(ROUTES.assets, this.accountId);
  }
}
