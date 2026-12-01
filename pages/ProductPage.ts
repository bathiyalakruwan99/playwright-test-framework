import type { Locator, Page } from '@playwright/test';
import { NavBar } from './components/NavBar';

export class ProductPage {
  readonly name: Locator;
  readonly unitPrice: Locator;
  readonly quantity: Locator;
  readonly addedToast: Locator;
  readonly nav: NavBar;

  constructor(private readonly page: Page) {
    this.name = page.getByTestId('product-name');
    this.unitPrice = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.addedToast = page.getByText('Product added to shopping cart.', { exact: true });
    this.nav = new NavBar(page);
  }

  async open(id: string): Promise<void> {
    await this.page.goto(`/product/${id}`, { waitUntil: 'domcontentloaded' });
  }

  async increaseQuantity(): Promise<void> {
    await this.page.getByTestId('increase-quantity').click();
  }

  async addToCart(): Promise<void> {
    await this.page.getByTestId('add-to-cart').click();
  }
}
