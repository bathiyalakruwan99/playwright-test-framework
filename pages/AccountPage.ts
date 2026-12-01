import type { Locator, Page } from '@playwright/test';
import { NavBar } from './components/NavBar';

export class AccountPage {
  readonly title: Locator;
  readonly nav: NavBar;

  constructor(page: Page) {
    this.title = page.getByTestId('page-title');
    this.nav = new NavBar(page);
  }
}
