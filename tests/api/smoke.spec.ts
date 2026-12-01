import { expect, test } from '@playwright/test';
import { ToolshopApi } from '../../api/ToolshopApi';

test('returns the first page of products', async ({ request }) => {
  const api = new ToolshopApi(request);
  const response = await api.getProducts(1);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');

  const { data, total, per_page, last_page } = await response.json();
  expect(Number.isInteger(total)).toBe(true);
  expect(Number.isInteger(per_page)).toBe(true);
  expect(per_page).toBeGreaterThan(0);
  expect(total).toBeGreaterThan(0);
  expect(last_page).toBe(Math.ceil(total / per_page));
  expect(Array.isArray(data)).toBe(true);
  expect(data).toHaveLength(Math.min(total, per_page));

  for (const product of data) {
    expect(product).toMatchObject({
      id: expect.stringMatching(/\S/),
      name: expect.stringMatching(/\S/),
      price: expect.any(Number),
    });
    expect(product.price).toBeGreaterThanOrEqual(0);
  }
});
