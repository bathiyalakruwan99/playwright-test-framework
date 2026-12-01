import { randomUUID } from 'node:crypto';
import type { ProductPage, ToolshopApi } from '../../api/ToolshopApi';
import { expect, test } from '../../fixtures/test';

async function getProduct(api: ToolshopApi): Promise<ProductPage['data'][number]> {
  const response = await api.listProducts({ page: 1, between: 'price,1,100', is_rental: false });
  await expect(response).toBeOK();
  const { data }: ProductPage = await response.json();
  expect(data.length).toBeGreaterThan(0);
  return data[0];
}

async function createCart(api: ToolshopApi): Promise<string> {
  const response = await api.createCart();
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  expect(id).toEqual(expect.stringMatching(/\S/));
  return id;
}

test('creates a cart and adds, updates, and removes a product', async ({ api }) => {
  const { id: productId, name, price } = await getProduct(api);
  const cartId = await createCart(api);
  const item = { product_id: productId, quantity: 2, product: { name, price } };

  const add = await api.addToCart(cartId, productId, item.quantity);
  expect(add.status()).toBe(200);
  expect(await add.json()).toEqual({ result: 'item added or updated' });

  const addedCart = await api.getCart(cartId);
  expect(addedCart.status()).toBe(200);
  expect(await addedCart.json()).toMatchObject({ id: cartId, cart_items: [item] });

  const updatedQuantity = 3;
  const update = await api.updateCartQuantity(cartId, productId, updatedQuantity);
  expect(update.status()).toBe(200);

  const updatedCart = await api.getCart(cartId);
  expect(updatedCart.status()).toBe(200);
  expect(await updatedCart.json()).toMatchObject({
    id: cartId,
    cart_items: [{ ...item, quantity: updatedQuantity }],
  });

  const remove = await api.removeFromCart(cartId, productId);
  expect(remove.status()).toBe(204);

  const emptiedCart = await api.getCart(cartId);
  expect(emptiedCart.status()).toBe(200);
  expect(await emptiedCart.json()).toMatchObject({ id: cartId, cart_items: [] });
});

for (const quantity of [1, 99]) {
  test(`accepts a cart quantity of ${quantity}`, async ({ api }) => {
    const { id: productId } = await getProduct(api);
    const cartId = await createCart(api);

    const add = await api.addToCart(cartId, productId, quantity);
    expect(add.status()).toBe(200);

    const cart = await api.getCart(cartId);
    expect(cart.status()).toBe(200);
    expect(await cart.json()).toMatchObject({
      id: cartId,
      cart_items: [{ product_id: productId, quantity }],
    });
  });
}

for (const quantity of [0, 100]) {
  test(`rejects a cart quantity of ${quantity} without changing the cart`, async ({ api }) => {
    const { id: productId } = await getProduct(api);
    const cartId = await createCart(api);
    const add = await api.addToCart(cartId, productId, 2);
    expect(add.status()).toBe(200);

    const before = await api.getCart(cartId);
    expect(before.status()).toBe(200);
    const { cart_items: originalItems } = await before.json();
    expect(originalItems).toMatchObject([{ product_id: productId, quantity: 2 }]);

    const rejected = await api.addToCart(cartId, productId, quantity);
    expect(rejected.status()).toBeGreaterThanOrEqual(400);
    expect(rejected.status()).toBeLessThan(500);

    const after = await api.getCart(cartId);
    expect(after.status()).toBe(200);
    const { cart_items: currentItems } = await after.json();
    expect(currentItems).toEqual(originalItems);
  });
}

test('rejects an invalid quantity with 422 as documented', {
  annotation: {
    type: 'issue',
    description: 'Known bug TS-001: API returns 404 instead of the documented 422 for invalid quantities',
  },
}, async ({ api }) => {
  const { id: productId } = await getProduct(api);
  const cartId = await createCart(api);
  const response = await api.addToCart(cartId, productId, 0);
  const signatureMessage = 'TS-001 signature changed - bug fixed or new error?';
  expect(response.status(), signatureMessage).toBe(404);
  expect(await response.json(), signatureMessage).toEqual({ message: 'Resource not found' });

  test.fail();
  expect(response.status()).toBe(422);
});

test('returns 404 for an unknown cart', async ({ api }) => {
  const response = await api.getCart(randomUUID());
  expect(response.status()).toBe(404);
});
