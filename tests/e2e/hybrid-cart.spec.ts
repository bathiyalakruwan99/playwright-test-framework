import { signInWithToken, useCart } from '../../fixtures/browser-state';
import { expect, test } from '../../fixtures/test';
import { CartPage } from '../../pages/CartPage';
import { formatUsd, toCents } from '../../test-data/money';

test('shows a cart prepared through the API', async ({ api, context, customer, orderableProducts, page }) => {
  expect(orderableProducts.length).toBeGreaterThanOrEqual(2);
  const [productA, productB] = orderableProducts;
  const items = [
    { product: productA, quantity: 2 },
    { product: productB, quantity: 1 },
  ].map(({ product, quantity }) => ({ product, quantity, lineCents: toCents(product.price) * quantity }));

  const response = await api.createCart();
  expect(response.status()).toBe(201);
  const { id: cartId } = await response.json();
  expect(cartId).toEqual(expect.stringMatching(/\S/));
  for (const { product, quantity } of items) {
    const add = await api.addToCart(cartId, product.id, quantity);
    expect(add.status()).toBe(200);
  }

  const totalQuantity = items.reduce((total, item) => total + item.quantity, 0);
  const totalCents = items.reduce((total, item) => total + item.lineCents, 0);
  await signInWithToken(context, customer.token);
  await useCart(context, cartId, totalQuantity);
  await page.goto('/checkout', { waitUntil: 'domcontentloaded' });

  const { first_name, last_name } = customer.user;
  await expect(page.getByTestId('nav-menu')).toHaveText(`${first_name} ${last_name}`);
  await expect(page.getByTestId('cart-quantity')).toHaveText(String(totalQuantity));

  const cart = new CartPage(page);
  await expect(cart.rows).toHaveCount(items.length);
  for (const { product, quantity, lineCents } of items) {
    const row = cart.rowFor(product.name);
    await expect(cart.quantityInput(row)).toHaveValue(String(quantity));
    await expect(cart.lineTotal(row)).toHaveText(formatUsd(lineCents));
  }
  await expect(cart.cartTotal).toHaveText(formatUsd(totalCents));
});
