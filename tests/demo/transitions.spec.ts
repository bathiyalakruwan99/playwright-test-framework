import { test, expect } from '@playwright/test';
import { states, seed, login, type State } from '../../fixtures/demo';

// PATCH oracle transcribed from PERMISSIONS.md, independent of app code.
const targets: Record<State, State[]> = {
  CREATED: ['CANCELLED'], ASSIGNED: ['ROUTE_PLANNED', 'CANCELLED'],
  ROUTE_PLANNED: ['IN_TRANSIT', 'CANCELLED'], IN_TRANSIT: [],
  DELIVERED: ['CLOSED'], CLOSED: [], CANCELLED: [],
};
for (const from of states) {
  for (const to of states) {
    test(`PATCH ${from} → ${to}`, async ({ request }) => {
      await login(request, 'dispatcher');
      const { url } = await seed(request, from);
      const before = await (await request.get(url)).json();
      expect(before.status).toBe(from);
      const response = await request.patch(url + '/status', { data: { status: to } });
      if (targets[from].includes(to)) {
        expect(response.status()).toBe(200);
        expect(await response.json()).toMatchObject({ status: to });
        expect(await (await request.get(url)).json()).toMatchObject({ status: to });
      } else {
        expect(response.status()).toBe(409);
        expect(await response.json()).toMatchObject({ error: { code: 'ILLEGAL_TRANSITION', field: 'status' } });
        expect(await (await request.get(url)).json()).toEqual(before);
      }
    });
  }
  test(`assign and journey commands from ${from}`, async ({ request }) => {
    await login(request, 'dispatcher');
    const { url } = await seed(request, from);
    const assign = await request.post(url + '/assign', { data: { vehicleId: 'TRUCK-001' } });
    if (from === 'CREATED') {
      expect(assign.status()).toBe(200);
      expect(await assign.json()).toMatchObject({ status: 'ASSIGNED', vehicleId: 'TRUCK-001' });
    } else {
      expect(assign.status()).toBe(409);
      expect(await assign.json()).toMatchObject({ error: { code: 'ILLEGAL_TRANSITION' } });
    }
    const complete = (task: string) => request.post(url + '/tasks/' + task + '/complete');
    if (from !== 'IN_TRANSIT') {
      const response = await complete('LOADING');
      expect(response.status()).toBe(409);
      expect(await response.json()).toMatchObject({ error: { code: 'NOT_IN_TRANSIT' } });
    } else {
      const early = await complete('UNLOADING');
      expect(early.status()).toBe(409);
      expect(await early.json()).toMatchObject({ error: { code: 'TASK_OUT_OF_ORDER' } });
      for (const task of ['LOADING', 'TRANSIT', 'UNLOADING']) {
        const response = await complete(task);
        expect(response.status()).toBe(200);
        expect((await response.json()).status).toBe(task === 'UNLOADING' ? 'DELIVERED' : 'IN_TRANSIT');
      }
    }
  });
}
