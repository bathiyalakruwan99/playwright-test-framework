import type { ProductPage } from '../../api/ToolshopApi';
import { expect, test } from '../../fixtures/test';
import { HomePage } from '../../pages/HomePage';

test('shows the first page of the product catalog', async ({ api, page }) => {
  const response = await api.listProducts({ page: 1, between: 'price,1,100', is_rental: false });
  await expect(response).toBeOK();
  const { data }: ProductPage = await response.json();
  expect(data.length).toBeGreaterThan(0);

  const home = new HomePage(page);
  await home.open();

  await expect(home.productCards).toHaveCount(data.length);
  for (const card of await home.productCards.all()) {
    const name = home.productName(card);
    const price = home.productPrice(card);
    await expect(name).toBeVisible();
    await expect(name).toHaveText(/\S/);
    await expect(price).toBeVisible();
    await expect(price).toHaveText(/^\$\d+\.\d{2}$/);
  }
});
