import { expect, test as base } from '@playwright/test';
import { ToolshopApi } from '../api/ToolshopApi';
import { buildUser, type User } from '../test-data/users';

interface Fixtures {
  api: ToolshopApi;
  registeredUser: { user: User; id: string | number };
}

export const test = base.extend<Fixtures>({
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
});

export { expect };
