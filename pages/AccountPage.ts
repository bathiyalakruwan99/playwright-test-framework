import type { Locator, Page } from '@playwright/test';

export class AccountPage {
  readonly title: Locator;
  readonly navMenu: Locator;

  constructor(page: Page) {
    this.title = page.getByTestId('page-title');
    this.navMenu = page.getByTestId('nav-menu');
  }
}
