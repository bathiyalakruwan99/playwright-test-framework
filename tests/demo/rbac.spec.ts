import { test, expect, type APIRequestContext } from '@playwright/test';
import { roles, login, seed, collection, payload } from '../../fixtures/demo';
import { ShipmentsPage } from '../../pages/demo/ShipmentsPage';

const actions = ['list', 'read', 'create', 'assign', 'status', 'complete', 'delete'] as const;
type Action = typeof actions[number];
const matrix = {
  admin: [...actions],
  dispatcher: ['list', 'read', 'create', 'assign', 'status', 'complete'],
  viewer: ['list', 'read'],
} satisfies Record<string, readonly Action[]>;

function invoke(request: APIRequestContext, url: string, action: Action) {
  switch (action) {
    case 'list': return request.get(collection);
    case 'read': return request.get(url);
    case 'create': return request.post(collection, { data: payload() });
    case 'assign': return request.post(url + '/assign', { data: { vehicleId: 'TRUCK-001' } });
    case 'status': return request.patch(url + '/status', { data: { status: 'CANCELLED' } });
    case 'complete': return request.post(url + '/tasks/LOADING/complete');
    case 'delete': return request.delete(url);
  }
}

for (const role of roles) {
  const allowed: readonly Action[] = matrix[role];
  for (const action of actions) {
    test(`API ${role} / ${action}`, async ({ request }) => {
      await login(request, 'admin');
      const { url, id } = await seed(request, action === 'complete' ? 'IN_TRANSIT' : 'CREATED');
      await login(request, role);
      const response = await invoke(request, url, action);
      if (!allowed.includes(action)) {
        expect(response.status()).toBe(403);
        expect(await response.json()).toMatchObject({ error: { code: 'FORBIDDEN' } });
        return;
      }
      expect(response.status()).toBe(action === 'create' ? 201 : action === 'delete' ? 204 : 200);
      if (action === 'delete') {
        expect((await request.get(url)).status()).toBe(404);
        return;
      }
      const data = await response.json();
      if (action === 'list') expect(data.items).toContainEqual(expect.objectContaining({ shipmentId: id }));
      if (action === 'read') expect(data.shipmentId).toBe(id);
      if (action === 'create') expect(data.status).toBe('CREATED');
      if (action === 'assign') expect(data.status).toBe('ASSIGNED');
      if (action === 'status') expect(data.status).toBe('CANCELLED');
      if (action === 'complete') expect(data.tasks[0]).toMatchObject({ type: 'LOADING', status: 'DONE' });
    });

    test(`UI ${role} / ${action}`, async ({ page, request }) => {
      await login(request, 'admin');
      const { reference, id } = await seed(request, action === 'complete' ? 'IN_TRANSIT' : 'CREATED');
      await login(page.request, role);
      const shipments = new ShipmentsPage(page);
      await page.goto('/shipments');
      if (action === 'list') {
        await expect(page.getByRole('link', { name: reference })).toBeVisible();
        return;
      }
      if (action === 'create') {
        if (allowed.includes(action)) await shipments.create();
        else {
          await expect(page.getByRole('link', { name: 'Create shipment' })).toHaveCount(0);
          expect((await shipments.openCreationDirectly())?.status()).toBe(403);
          await shipments.expectForbidden();
        }
        return;
      }
      await page.getByRole('link', { name: reference }).click();
      await expect(page.getByRole('heading', { name: reference })).toBeVisible();
      if (action === 'read') return;
      const buttons = { assign: 'Assign vehicle', status: 'Change status', complete: 'Complete LOADING', delete: 'Delete shipment' };
      if (!allowed.includes(action)) {
        await expect(page.getByRole('button', { name: buttons[action] })).toHaveCount(0);
        return;
      }
      if (action === 'assign') await shipments.assign();
      if (action === 'status') await shipments.changeStatus('CANCELLED');
      if (action === 'complete') await shipments.complete('LOADING');
      if (action === 'delete') {
        await page.getByRole('button', { name: buttons.delete }).click();
        await expect(page).toHaveURL(/\/shipments$/);
        expect((await request.get(collection + '/' + id)).status()).toBe(404);
      }
    });
  }
}
