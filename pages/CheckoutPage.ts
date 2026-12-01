import type { Locator, Page, Response } from '@playwright/test';
import { NavBar } from './components/NavBar';

export class CheckoutPage {
  readonly cartProceed: Locator;
  readonly signInProceed: Locator;
  readonly addressProceed: Locator;
  readonly paymentMethod: Locator;
  readonly finishButton: Locator;
  readonly signedInText: Locator;
  readonly paymentSuccess: Locator;
  readonly orderConfirmation: Locator;
  readonly nav: NavBar;

  constructor(private readonly page: Page) {
    this.cartProceed = page.getByTestId('proceed-1');
    this.signInProceed = page.getByTestId('proceed-2');
    this.addressProceed = page.getByTestId('proceed-3');
    this.paymentMethod = page.getByTestId('payment-method');
    this.finishButton = page.getByTestId('finish');
    this.signedInText = page.getByText(/you are already logged in/i);
    this.paymentSuccess = page.getByTestId('payment-success-message');
    this.orderConfirmation = page.getByText(/Thanks for your order! Your invoice number is/);
    this.nav = new NavBar(page);
  }

  async proceedFromCart(): Promise<void> {
    await this.cartProceed.click();
  }

  async proceedAsSignedIn(): Promise<void> {
    await this.signInProceed.click();
  }

  async proceedFromAddress(): Promise<void> {
    await this.addressProceed.click();
  }

  async payWith(method: 'cash-on-delivery'): Promise<void> {
    await this.paymentMethod.selectOption(method);
    await this.finishButton.click();
  }

  // Start waiting for the invoice POST *before* clicking, so a fast reply is not missed.
  // Promise.all creates the wait first (array order), then clicks, then resolves when both are done.
  async confirm(): Promise<Response> {
    const [reply] = await Promise.all([
      this.page.waitForResponse(
        (response) => response.url().endsWith('/invoices') && response.request().method() === 'POST',
      ),
      this.finishButton.click(),
    ]);
    return reply;
  }

  async invoiceNumber(): Promise<string> {
    const confirmation = await this.orderConfirmation.innerText();
    const invoiceNumber = confirmation.match(/INV-\d+/)?.[0];
    if (!invoiceNumber) {
      throw new Error(`Missing invoice number in checkout confirmation: ${confirmation}`);
    }
    return invoiceNumber;
  }
}
