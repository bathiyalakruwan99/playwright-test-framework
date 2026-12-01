import { signInWithToken } from '../../fixtures/browser-state';
import { expect, test } from '../../fixtures/test';
import { CheckoutPage } from '../../pages/CheckoutPage';
import { ProductPage } from '../../pages/ProductPage';
import { toCents } from '../../test-data/money';

interface Invoice {
  invoice_number: string;
  subtotal: number;
  total: number;
  billing_country: string;
  billing_postal_code: string;
  invoicelines: { product_id: string; quantity: number; unit_price: number }[];
  payment: { payment_method: string };
}

// A failed assertion after confirmation must not trigger another order.
test.describe.configure({ retries: 0 });

test('places a cash-on-delivery order in the UI and finds the invoice through the API @order', async ({
  api, context, customer, orderableProducts, page,
}, testInfo) => {
  test.skip(testInfo.repeatEachIndex > 0, 'Places a real order; runs once per invocation');
  expect(orderableProducts.length, 'Checkout needs a third orderable product so it can avoid the two used in the cart tests')
    .toBeGreaterThanOrEqual(3);
  const item = orderableProducts.at(-1)!;
  const quantity = 1;
  const unitCents = toCents(item.price);
  const orderCents = unitCents * quantity;
  const paymentMethod = 'cash-on-delivery';

  await signInWithToken(context, customer.token);
  const product = new ProductPage(page);
  await product.open(item.id);
  await expect(product.name).toHaveText(item.name);
  await expect(product.quantity).toHaveValue(String(quantity));
  await product.addToCart();
  await expect(product.addedToast).toBeVisible();
  await expect(product.cartQuantity).toHaveText(String(quantity));

  const checkout = new CheckoutPage(page);
  await product.cartLink.click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(checkout.cartProceed).toBeVisible();
  await checkout.proceedFromCart();
  await expect(checkout.signedInText).toBeVisible();
  await expect(checkout.signInProceed).toBeVisible();
  await checkout.proceedAsSignedIn();
  await expect(checkout.addressProceed).toBeVisible();
  await checkout.proceedFromAddress();
  await expect(checkout.paymentMethod).toBeVisible();
  await checkout.payWith(paymentMethod);
  await expect(checkout.paymentSuccess).toHaveText('Payment was successful');
  await expect(checkout.finishButton).toHaveText('Confirm');
  const invoiceReply = page.waitForResponse(
    (reply) => reply.url().endsWith('/invoices') && reply.request().method() === 'POST',
  );
  await checkout.confirm();
  // Keep the server's reply so a rejected order explains itself in the report.
  const reply = await invoiceReply;
  const replyBody = await reply.text();
  await test.info().attach('POST /invoices reply', { body: replyBody, contentType: 'application/json' });
  expect(reply.status(), `POST /invoices replied: ${replyBody}`).toBe(201);
  await expect(checkout.orderConfirmation).toHaveText(/Thanks for your order! Your invoice number is INV-\d+\./);
  const invoiceNumber = await checkout.invoiceNumber();
  await expect(product.cartQuantity).toHaveCount(0);

  const response = await api.invoices(customer.token);
  await expect(response).toBeOK();
  const { data }: { data: Invoice[] } = await response.json();
  expect(data.map(({ invoice_number }) => invoice_number)).toEqual([invoiceNumber]);
  const [invoice] = data;

  expect(invoice).toMatchObject({
    billing_country: 'NL',
    billing_postal_code: '1234AB',
    payment: { payment_method: paymentMethod },
    invoicelines: [{ product_id: item.id, quantity }],
  });
  expect(toCents(invoice.invoicelines[0].unit_price)).toBe(unitCents);
  expect(toCents(invoice.subtotal)).toBe(orderCents);
  expect(toCents(invoice.total)).toBe(orderCents);
});
