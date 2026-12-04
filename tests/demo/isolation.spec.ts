import { test, expect } from '@playwright/test';
import { tenants, roles, seed, login, collection } from '../../fixtures/demo';

for (const tenant of tenants) {
  for (const role of roles) {
    test(`${tenant} / ${role} sees only its tenant`, async ({ request, page }) => {
      const other = tenants.find(t => t !== tenant)!;
      await login(request, 'admin', other);
      const foreign = await seed(request);
      const original = await (await request.get(foreign.url)).json();
      await login(request, 'admin', tenant);
      const own = await seed(request);
      await login(page.request, role, tenant);
      const api = page.request;
      const listing = await api.get(collection, { params: { tenant: other } });
      expect(listing.status()).toBe(200);
      const { items } = await listing.json();
      expect(items).toContainEqual(expect.objectContaining({ shipmentId: own.id }));
      expect(items).not.toContainEqual(expect.objectContaining({ shipmentId: foreign.id }));
      await page.goto('/shipments');
      await expect(page.getByRole('link', { name: own.reference })).toBeVisible();
      await expect(page.getByText(foreign.reference)).toHaveCount(0);

      for (const url of [foreign.url, collection + '/' + other + '-9999999']) {
        for (const response of [
          await api.get(url), await api.post(url + '/assign', { data: { vehicleId: 'TRUCK-001' } }),
          await api.patch(url + '/status', { data: { status: 'CANCELLED' } }),
          await api.post(url + '/tasks/LOADING/complete'), await api.delete(url),
        ]) {
          expect(response.status()).toBe(404);
          expect(await response.json()).toEqual({ error: { code: 'NOT_FOUND', field: 'shipmentId' } });
        }
        expect((await page.goto(url.slice(4)))?.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'NOT_FOUND' })).toBeVisible();
        await expect(page.getByText(foreign.reference)).toHaveCount(0);
      }
      await login(request, 'admin', other);
      expect(await (await request.get(foreign.url)).json()).toEqual(original);
    });
  }
}
test('anonymous sessions cannot open shipment pages or API', async ({ page }) => {
  const invalid = await page.request.post('/api/login', { data: { email: 'unknown@example.test', password: '' } });
  expect(invalid.status()).toBe(401);
  expect((await page.request.get(collection)).status()).toBe(401);
  expect((await page.goto('/shipments'))?.status()).toBe(401);
  await expect(page.getByRole('heading', { name: 'UNAUTHORIZED' })).toBeVisible();
});
