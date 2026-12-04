import { expect, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';

export const roles = ['admin', 'dispatcher', 'viewer'] as const;
export type Role = typeof roles[number];
export const tenants = ['acme-freight', 'blue-river-logistics'] as const;
export const password = process.env.DEMO_PASSWORD ?? 'demo-password';
export const collection = '/api/shipments';
export function payload() {
  return { reference: randomUUID().toUpperCase(), customerId: 'CUSTOMER-ALPHA', vehicleType: 'TRUCK',
    origin: 'WAREHOUSE-ALPHA', destination: 'CUSTOMER-SITE-BETA', weightKg: 1200 };
}
export async function login(api: APIRequestContext, role: Role, tenant: string = tenants[0]) {
  const response = await api.post('/api/login', { data: { email: `${role}@${tenant}.example.test`, password } });
  expect(response.status()).toBe(200);
}
export const states = ['CREATED', 'ASSIGNED', 'ROUTE_PLANNED', 'IN_TRANSIT', 'DELIVERED', 'CLOSED', 'CANCELLED'] as const;
export type State = typeof states[number];
export async function seed(api: APIRequestContext, state: State = 'CREATED') {
  const data = payload();
  const result = await api.post(collection, { data });
  expect(result.status()).toBe(201);
  const { shipmentId: id } = await result.json() as {shipmentId: string};
  const url = collection + '/' + id;
  const status = async (value: State) => {
    expect((await api.patch(url + '/status', { data: { status: value } })).status()).toBe(200);
  };
  if (state === 'CANCELLED') await status(state);
  else if (state !== 'CREATED') {
    expect((await api.post(url + '/assign', { data: { vehicleId: 'TRUCK-001' } })).status()).toBe(200);
    if (state !== 'ASSIGNED') await status('ROUTE_PLANNED');
    if (['IN_TRANSIT', 'DELIVERED', 'CLOSED'].includes(state)) await status('IN_TRANSIT');
    if (state === 'DELIVERED' || state === 'CLOSED') {
      for (const task of ['LOADING', 'TRANSIT', 'UNLOADING'])
        expect((await api.post(url + '/tasks/' + task + '/complete')).status()).toBe(200);
      if (state === 'CLOSED') await status(state);
    }
  }
  return { id, url, reference: data.reference };
}
