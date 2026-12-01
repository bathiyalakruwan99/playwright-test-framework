import type { Page } from '@playwright/test';
import type { Category, CategoryTree, ProductListParams, ProductPage } from '../../api/ToolshopApi';
import { expect, test } from '../../fixtures/test';
import { HomePage } from '../../pages/HomePage';
import { parsePrice } from '../../test-data/money';

const homeFilters = { page: 1, between: 'price,1,100', is_rental: false } satisfies ProductListParams;

async function openCatalog(page: Page): Promise<HomePage> {
  const home = new HomePage(page);
  await home.open();
  await expect(home.productNames.first()).toBeVisible();
  return home;
}

test('searches for pliers and shows the API results in order', async ({ page, api }) => {
  const term = 'pliers';
  const response = await api.searchProducts(term);
  await expect(response).toBeOK();
  const { data }: ProductPage = await response.json();
  expect(data.length).toBeGreaterThan(0);

  const home = await openCatalog(page);
  await home.search(term);

  await expect(home.searchCaption).toHaveText(`Searched for: ${term}`);
  await expect(home.productNames).toHaveText(data.map(({ name }) => name));
  for (const name of await home.productNames.allTextContents()) {
    expect(name.toLowerCase()).toContain(term);
  }
});

test('shows a no-results message for an unmatched search', async ({ page, api }) => {
  const term = 'no-matching-tool-7f42ac';
  const response = await api.searchProducts(term);
  await expect(response).toBeOK();
  const { data }: ProductPage = await response.json();
  expect(data).toHaveLength(0);

  const home = await openCatalog(page);
  await home.search(term);

  await expect(home.noResults).toHaveText('There are no products found.');
  await expect(home.productCards).toHaveCount(data.length);
});

for (const direction of ['asc', 'desc'] as const) {
  test(`sorts the catalog by price (${direction})`, async ({ page, api }) => {
    const sort = `price,${direction}` as const;
    const response = await api.listProducts({ ...homeFilters, sort });
    await expect(response).toBeOK();
    const { data }: ProductPage = await response.json();
    expect(data.length).toBeGreaterThan(1);

    const home = await openCatalog(page);
    await home.sortBy(sort);

    await expect(home.productNames).toHaveText(data.map(({ name }) => name));
    await expect(home.productPrices).toHaveCount(data.length);
    const prices = (await home.productPrices.allTextContents()).map(parsePrice);
    expect(prices).toEqual([...prices].sort((a, b) => (direction === 'asc' ? a - b : b - a)));
  });
}

test('sorts the catalog by name (asc)', async ({ page, api }) => {
  const sort = 'name,asc';
  const response = await api.listProducts({ ...homeFilters, sort });
  await expect(response).toBeOK();
  const { data }: ProductPage = await response.json();
  expect(data.length).toBeGreaterThan(1);

  const home = await openCatalog(page);
  await home.sortBy(sort);

  await expect(home.productNames).toHaveText(data.map(({ name }) => name));
});

test('filters the catalog by Hammer', async ({ page, api }) => {
  const categoryName = 'Hammer';
  const treeResponse = await api.categoryTree();
  await expect(treeResponse).toBeOK();
  const tree: CategoryTree = await treeResponse.json();
  const category = tree.flatMap(({ sub_categories }) => sub_categories)
    .find(({ name }) => name === categoryName);
  if (!category) throw new Error(`Category ${categoryName} was not found in the API tree`);

  const response = await api.listProducts({ ...homeFilters, by_category: category.id });
  await expect(response).toBeOK();
  const { data }: ProductPage & { data: { category: Category }[] } = await response.json();
  expect(data.length).toBeGreaterThan(0);
  for (const product of data) {
    expect(product.category.id).toBe(category.id);
  }

  const home = await openCatalog(page);
  await home.filterByCategory(categoryName);

  await expect(home.productNames).toHaveText(data.map(({ name }) => name));
});
