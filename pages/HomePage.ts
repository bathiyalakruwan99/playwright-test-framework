import type { Locator, Page } from '@playwright/test';
import type { ProductSort } from '../api/ToolshopApi';

export class HomePage {
  readonly productCards: Locator;
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly searchCaption: Locator;
  readonly noResults: Locator;

  constructor(private readonly page: Page) {
    this.productCards = page.locator('[data-test^="product-"]').filter({
      has: page.getByTestId('product-name'),
    });
    this.productNames = this.productName(this.productCards);
    this.productPrices = this.productPrice(this.productCards);
    this.searchCaption = page.getByTestId('search-caption');
    this.noResults = page.getByTestId('no-results');
  }

  async open(): Promise<void> {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
  }

  async search(term: string): Promise<void> {
    await this.page.getByTestId('search-query').fill(term);
    await this.page.getByTestId('search-submit').click();
  }

  async sortBy(value: ProductSort): Promise<void> {
    await this.page.getByTestId('sort').selectOption(value);
  }

  async filterByCategory(name: string): Promise<void> {
    await this.page.getByLabel(name, { exact: true }).check();
  }

  productName(card: Locator): Locator {
    return card.getByTestId('product-name');
  }

  productPrice(card: Locator): Locator {
    return card.getByTestId('product-price');
  }
}
