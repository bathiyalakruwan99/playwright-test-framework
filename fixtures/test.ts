import { expect, test as base } from '@playwright/test';
import { type ProductPage, ToolshopApi } from '../api/ToolshopApi';
import { buildAddress, buildUser, type User } from '../test-data/users';
import { setBrowserStateOrigin } from './browser-state';

type CatalogProduct = ProductPage['data'][number] & { is_eco_friendly: boolean; in_stock: boolean };

interface Fixtures {
  api: ToolshopApi;
  registeredUser: { user: User; id: string | number };
  customer: { user: User; token: string };
  orderableProducts: CatalogProduct[];
}

export const test = base.extend<Fixtures>({
  context: async ({ context, baseURL }, use) => {
    setBrowserStateOrigin(context, baseURL);
    await use(context);
  },

  api: async ({ request }, use) => {
    await use(new ToolshopApi(request));
  },

  registeredUser: async ({ api }, use) => {
    const user = buildUser();
    const response = await api.register(user);
    expect(response.status()).toBe(201);
    const { id } = await response.json();
    expect(id).toBeDefined();
    await use({ user, id });
  },

  customer: async ({ api }, use) => {
    const user = buildUser({ address: buildAddress() });
    const registration = await api.register(user);
    expect(registration.status()).toBe(201);

    const login = await api.login(user.email, user.password);
    expect(login.status()).toBe(200);
    const { access_token: token } = await login.json();
    expect(token).toEqual(expect.stringMatching(/\S/));
    await use({ user, token });
  },

  // Products a UI test can add and buy: in stock (the checkout test itself uses up stock on the shared demo)
  // and not eco-friendly (no eco discount, so expected totals stay unit price x quantity).
  orderableProducts: async ({ api }, use) => {
    const response = await api.listProducts({ page: 1, between: 'price,1,100', is_rental: false });
    await expect(response).toBeOK();
    const { data }: { data: CatalogProduct[] } = await response.json();
    await use(data.filter((product) => product.in_stock && !product.is_eco_friendly));
  },
});

export { expect };
