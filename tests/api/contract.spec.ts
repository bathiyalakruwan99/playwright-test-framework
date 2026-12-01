import type { ProductPage } from '../../api/ToolshopApi';
import { expectToMatchSchema } from '../../api/schema-check';
import {
  cartSchema,
  categoryTreeSchema,
  productDetailSchema,
  productPageSchema,
  productSchema,
  userSchema,
} from '../../api/schemas';
import { expect, test } from '../../fixtures/test';

test('matches the paginated product list schema', async ({ api }) => {
  const response = await api.getProducts(1);
  expect(response.status()).toBe(200);
  expectToMatchSchema(await response.json(), productPageSchema, 'GET /products');
});

test('matches the product detail schema', async ({ api }) => {
  const catalog = await api.getProducts(1);
  expect(catalog.status()).toBe(200);
  const { data }: ProductPage = await catalog.json();
  expect(data.length).toBeGreaterThan(0);

  const response = await api.getProduct(data[0].id);
  expect(response.status()).toBe(200);
  expectToMatchSchema(await response.json(), productDetailSchema, 'GET /products/{id}');
});

test('matches the schema for a cart containing a product', async ({ api }) => {
  const catalog = await api.listProducts({ page: 1, is_rental: false });
  expect(catalog.status()).toBe(200);
  const { data }: ProductPage = await catalog.json();
  expect(data.length).toBeGreaterThan(0);

  const creation = await api.createCart();
  expect(creation.status()).toBe(201);
  const { id: cartId }: { id: string } = await creation.json();
  expect(cartId).toEqual(expect.stringMatching(/\S/));

  const added = await api.addToCart(cartId, data[0].id, 1);
  expect(added.status()).toBe(200);

  const response = await api.getCart(cartId);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expectToMatchSchema(body, cartSchema, 'GET /carts/{id}');
  expect(body.cart_items).toHaveLength(1);
});

test('matches the category tree schema', async ({ api }) => {
  const response = await api.categoryTree();
  expect(response.status()).toBe(200);
  expectToMatchSchema(await response.json(), categoryTreeSchema, 'GET /categories/tree');
});

test('matches the authenticated user schema', async ({ api, registeredUser }) => {
  const { user } = registeredUser;
  const login = await api.login(user.email, user.password);
  expect(login.status()).toBe(200);
  const { access_token: token }: { access_token: string } = await login.json();
  expect(token).toEqual(expect.stringMatching(/\S/));

  const response = await api.me(token);
  expect(response.status()).toBe(200);
  expectToMatchSchema(await response.json(), userSchema, 'GET /users/me');
});

test('reports both a missing product name and a string price', () => {
  const product = {
    id: 'product-id',
    description: 'A claw hammer',
    co2_rating: 'A',
    price: '12.00',
    is_location_offer: false,
    is_rental: false,
    in_stock: true,
    is_eco_friendly: false,
    category: { id: 'category-id', name: 'Hammer', slug: 'hammer' },
    brand: { id: 'brand-id', name: 'Toolshop' },
    product_image: {},
  };

  expect(() => expectToMatchSchema(product, productSchema, 'Product')).toThrow(
    /(?=[\s\S]*\/name must have required property 'name')(?=[\s\S]*\/price must be number)/,
  );
});
