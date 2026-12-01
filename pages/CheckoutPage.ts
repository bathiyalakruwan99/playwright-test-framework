import type { Locator, Page } from '@playwright/test';

export class CheckoutPage {
  readonly cartProceed: Locator;
  readonly signInProceed: Locator;
  readonly addressProceed: Locator;
  readonly paymentMethod: Locator;
  readonly finishButton: Locator;
  readonly signedInText: Locator;
  readonly paymentSuccess: Locator;
  readonly orderConfirmation: Locator;

  constructor(page: Page) {
    this.cartProceed = page.getByTestId('proceed-1');
    this.signInProceed = page.getByTestId('proceed-2');
    this.addressProceed = page.getByTestId('proceed-3');
    this.paymentMethod = page.getByTestId('payment-method');
    this.finishButton = page.getByTestId('finish');
    this.signedInText = page.getByText(/you are already logged in/i);
    this.paymentSuccess = page.getByTestId('payment-success-message');
    this.orderConfirmation = page.getByText(/Thanks for your order! Your invoice number is/);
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

  async confirm(): Promise<void> {
    await this.finishButton.click();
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
