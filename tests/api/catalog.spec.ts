import type { Category, CategoryTree, ProductPage } from '../../api/ToolshopApi';
import { expect, test } from '../../fixtures/test';

test('returns only products matching the pliers search', async ({ api }) => {
  const term = 'pliers';
  const response = await api.searchProducts(term);
  await expect(response).toBeOK();
  const { data }: ProductPage = await response.json();

  expect(data.length).toBeGreaterThan(0);
  for (const { name } of data) {
    expect(name.toLowerCase()).toContain(term);
  }
});

for (const direction of ['asc', 'desc'] as const) {
  test(`returns products sorted by price (${direction})`, async ({ api }) => {
    const response = await api.listProducts({ page: 1, sort: `price,${direction}` });
    await expect(response).toBeOK();
    const { data }: ProductPage = await response.json();

    const prices = data.map(({ price }) => price);
    expect(prices.length).toBeGreaterThan(1);
    expect(prices).toEqual([...prices].sort((a, b) => (direction === 'asc' ? a - b : b - a)));
  });
}

test('returns products priced between 10 and 30 inclusive', async ({ api }) => {
  const response = await api.listProducts({ page: 1, between: 'price,10,30' });
  await expect(response).toBeOK();
  const { data }: ProductPage = await response.json();

  expect(data.length).toBeGreaterThan(0);
  for (const { price } of data) {
    expect(price).toBeGreaterThanOrEqual(10);
    expect(price).toBeLessThanOrEqual(30);
  }
});

test('returns products for the Hammer category with a consistent total', async ({ api }) => {
  const categoryName = 'Hammer';
  const treeResponse = await api.categoryTree();
  await expect(treeResponse).toBeOK();
  const tree: CategoryTree = await treeResponse.json();
  const category = tree.flatMap(({ sub_categories }) => sub_categories)
    .find(({ name }) => name === categoryName);
  if (!category) throw new Error(`Category ${categoryName} was not found in the API tree`);

  const response = await api.listProducts({ page: 1, by_category: category.id });
  await expect(response).toBeOK();
  const { data, total, per_page }: ProductPage & { data: { category: Category }[] } = await response.json();

  expect(data.length).toBeGreaterThan(0);
  for (const product of data) {
    expect(product.category.id).toBe(category.id);
  }
  expect(total).toBeGreaterThan(0);
  if (total <= per_page) {
    expect(data).toHaveLength(total);
  }
});
