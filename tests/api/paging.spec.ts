import type { ProductPage, ToolshopApi } from '../../api/ToolshopApi';
import { expect, test } from '../../fixtures/test';

async function readFirstPage(api: ToolshopApi): Promise<ProductPage> {
  const response = await api.getProducts(1);
  expect(response.status()).toBe(200);
  const page: ProductPage = await response.json();
  expect(page.current_page).toBe(1);
  expect(page.last_page).toBeGreaterThanOrEqual(1);
  return page;
}

test('returns the remaining products on the last page', async ({ api }) => {
  const { total, per_page, last_page } = await readFirstPage(api);

  const response = await api.getProducts(last_page);
  expect(response.status()).toBe(200);
  const page: ProductPage = await response.json();
  expect(page.current_page).toBe(last_page);
  expect(page.data).toHaveLength(total - per_page * (last_page - 1));
});

test('returns an empty page with null bounds beyond the last page', async ({ api }) => {
  const { last_page } = await readFirstPage(api);

  const response = await api.getProducts(last_page + 1);
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ data: [], from: null, to: null });
});

for (const page of [0, -1, 'abc']) {
  test(`returns page 1 for page=${page} (observed)`, async ({ api }) => {
    const response = await api.getProducts(page);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ current_page: 1 });
  });
}
