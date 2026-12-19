import { Given, Then, When } from '../tests/fixtures/test.fixture';

Given('the user is on the trade page', async ({ tradePage }) => {
  await tradePage.open();
});

Given('the user is on the assets page', async ({ assetsPage }) => {
  await assetsPage.open();
});

When('the user opens {string} from the side navigation', async ({ shell }, label: string) => {
  await shell.navigateTo(label);
});

Then('the {string} page is displayed', async ({ tradePage }, path: string) => {
  await tradePage.expectRoute(`/web/${path}`);
});
