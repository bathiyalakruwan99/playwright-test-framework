import type { Locator, Page } from '@playwright/test';

export class ProductPage {
  readonly name: Locator;
  readonly unitPrice: Locator;
  readonly quantity: Locator;
  readonly addedToast: Locator;
  readonly cartQuantity: Locator;
  readonly cartLink: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByTestId('product-name');
    this.unitPrice = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.addedToast = page.getByText('Product added to shopping cart.', { exact: true });
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.cartLink = page.getByTestId('nav-cart');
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
