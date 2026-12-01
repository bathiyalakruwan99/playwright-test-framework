import { expect, test } from '@playwright/test';
import { HomePage } from '../../pages/HomePage';

test('shows the first page of the product catalog', async ({ page }) => {
  const home = new HomePage(page);
  await home.open();

  await expect(home.productCards).toHaveCount(9);
  for (const card of await home.productCards.all()) {
    const name = home.productName(card);
    const price = home.productPrice(card);
    await expect(name).toBeVisible();
    await expect(name).toHaveText(/\S/);
    await expect(price).toBeVisible();
    await expect(price).toHaveText(/\S/);
  }
});
