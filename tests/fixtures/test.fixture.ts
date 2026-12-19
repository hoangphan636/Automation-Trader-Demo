import { test as base, createBdd } from 'playwright-bdd';
import type { Page } from '@playwright/test';
import { AppShell } from '../../pages/AppShell';
import { AssetsPage } from '../../pages/AssetsPage';
import { LoginPage } from '../../pages/LoginPage';
import { TradePage } from '../../pages/TradePage';
import { Credentials, getCredentials } from '../../config/credentials';

interface Fixtures {
  credentials: Credentials;
  loginPage: LoginPage;
  shell: AppShell;
  tradePage: TradePage;
  assetsPage: AssetsPage;
}

function pageFixture<T>(PageObject: new (page: Page) => T) {
  return async ({ page }: { page: Page }, use: (value: T) => Promise<void>) => use(new PageObject(page));
}

export const test = base.extend<Fixtures>({
  credentials: async ({}, use) => {
    await use(getCredentials());
  },
  loginPage: pageFixture(LoginPage),
  shell: async ({ tradePage }, use) => use(tradePage.shell),
  tradePage: pageFixture(TradePage),
  assetsPage: pageFixture(AssetsPage),
});

export const { Given, When, Then, AfterStep } = createBdd(test);
