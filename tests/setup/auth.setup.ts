import fs from 'fs';
import path from 'path';
import { test as setup } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { getCredentials } from '../../config/credentials';
import { AUTH_FILE } from '../../config/paths';

const authFile = path.resolve(AUTH_FILE);

setup('authenticate the demo account once', async ({ page }) => {
  const { accountId, password } = getCredentials();

  const loginPage = new LoginPage(page);
  await loginPage.open();
  await loginPage.login(accountId, password);
  await loginPage.expectLoggedIn();

  fs.mkdirSync(path.dirname(authFile), { recursive: true });
  await page.context().storageState({ path: authFile });
});
