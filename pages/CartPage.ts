import type { Locator, Page } from '@playwright/test';
import { NavBar } from './components/NavBar';

export class CartPage {
  readonly rows: Locator;
  readonly cartTotal: Locator;
  readonly nav: NavBar;

  constructor(private readonly page: Page) {
    this.rows = page.locator('table tbody tr');
    this.cartTotal = page.getByTestId('cart-total');
    this.nav = new NavBar(page);
  }

  async open(): Promise<void> {
    await this.page.goto('/checkout', { waitUntil: 'domcontentloaded' });
  }

  async reload(): Promise<void> {
    await this.page.reload();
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

  async updateQuantity(row: Locator, quantity: number): Promise<void> {
    const input = this.quantityInput(row);
    await input.fill(String(quantity));
    await input.press('Tab');
  }

  async removeProduct(row: Locator): Promise<void> {
    // The remove link has no data-test attribute or accessible name.
    await row.locator('a.btn-danger').click();
  }

  lineTotal(row: Locator): Locator {
    return row.getByTestId('line-price');
  }
}
