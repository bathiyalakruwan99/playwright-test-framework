import type { Locator, Page } from '@playwright/test';

export class NavBar {
  readonly userMenu: Locator;
  readonly cartQuantity: Locator;
  readonly cartLink: Locator;

  constructor(page: Page) {
    this.userMenu = page.getByTestId('nav-menu');
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.cartLink = page.getByTestId('nav-cart');
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
