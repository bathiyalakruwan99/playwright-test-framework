import type { Locator, Page } from '@playwright/test';

export class HomePage {
  readonly productCards: Locator;

  constructor(private readonly page: Page) {
    this.productCards = page.locator('[data-test^="product-"]').filter({
      has: page.getByTestId('product-name'),
    });
  }

  async open(): Promise<void> {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
  }

  productName(card: Locator): Locator {
    return card.getByTestId('product-name');
  }

  productPrice(card: Locator): Locator {
    return card.getByTestId('product-price');
  }
}
