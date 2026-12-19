import { expect } from '@playwright/test';
import { Given, Then, When } from '../tests/fixtures/test.fixture';
import { ROUTES } from '../config/routes';

const INCORRECT_PASSWORD = 'Incorrect#Pass123';

Given('the user opens the login page', async ({ loginPage }) => {
  await loginPage.open();
});

When('the user enters only the account ID', async ({ loginPage, credentials }) => {
  await loginPage.accountId.fill(credentials.accountId);
});

When('the user logs in with the demo account ID and an incorrect password', async ({ loginPage, credentials }) => {
  await loginPage.login(credentials.accountId, INCORRECT_PASSWORD);
});

When('the user logs in with the demo credentials', async ({ loginPage, credentials }) => {
  await loginPage.login(credentials.accountId, credentials.password);
});

When('the user opens the trade page without a session', async ({ page }) => {
  await page.goto(ROUTES.trade);
});

Then('the Log In button is disabled', async ({ loginPage }) => {
  await expect(loginPage.loginButton).toBeDisabled();
});

Then('the login form shows {string}', async ({ loginPage }, message: string) => {
  await expect(loginPage.exactText(message)).toBeVisible();
});

Then('the trade page for the demo account is displayed', async ({ loginPage, shell }) => {
  await loginPage.expectLoggedIn();
  await expect(shell.accountChip).toBeVisible();
});

Then('the user is redirected to the login page', async ({ loginPage }) => {
  await loginPage.expectRoute(ROUTES.login);
  await expect(loginPage.loginButton).toBeVisible();
});
