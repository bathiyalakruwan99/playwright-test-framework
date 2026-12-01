import type { Locator, Page } from '@playwright/test';

export class CartPage {
  readonly rows: Locator;
  readonly cartTotal: Locator;

  constructor(private readonly page: Page) {
    this.rows = page.locator('table tbody tr');
    this.cartTotal = page.getByTestId('cart-total');
  }

  rowFor(name: string): Locator {
    const title = this.page.getByTestId('product-title')
      .and(this.page.getByText(name, { exact: true }));
    return this.rows.filter({ has: title });
  }

  quantityInput(row: Locator): Locator {
    return row.getByTestId('product-quantity');
  }

  unitPrice(row: Locator): Locator {
    return row.getByTestId('product-price');
  }

  removeButton(row: Locator): Locator {
    // The remove link has no data-test attribute or accessible name.
    return row.locator('a.btn-danger');
  }

  lineTotal(row: Locator): Locator {
    return row.getByTestId('line-price');
  }
}
