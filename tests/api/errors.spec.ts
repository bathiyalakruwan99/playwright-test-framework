import { randomUUID } from 'node:crypto';
import { expectToMatchSchema } from '../../api/schema-check';
import { errorSchema } from '../../api/schemas';
import { expect, test } from '../../fixtures/test';

test('returns 404 for an unknown product', async ({ api }) => {
  const response = await api.getProduct(randomUUID());
  expect(response.status()).toBe(404);
  const body = await response.json();
  expectToMatchSchema(body, errorSchema, 'GET /products/{id}');
  expect(body.message).toBe('Requested item not found');
});

for (const { title, token } of [
  { title: 'returns 401 for invoices without a token', token: undefined },
  { title: 'returns 401 for invoices with a malformed token', token: 'not.a.token' },
]) {
  test(title, async ({ api }) => {
    const response = await api.invoices(token);
    expect(response.status()).toBe(401);
    const body = await response.json();
    expectToMatchSchema(body, errorSchema, 'GET /invoices');
    expect(body.message).toBe('Unauthorized');
  });
}

test('matches the 401 error schema for users/me without a token', async ({ api }) => {
  const response = await api.me();
  expect(response.status()).toBe(401);
  const body = await response.json();
  expectToMatchSchema(body, errorSchema, 'GET /users/me');
  expect(body.message).toBe('Unauthorized');
});

test('returns 422 with required field errors for empty registration', async ({ api }) => {
  const response = await api.register({});
  expect(response.status()).toBe(422);
  expect(Object.keys(await response.json())).toEqual(expect.arrayContaining([
    'first_name', 'last_name', 'email', 'password',
  ]));
});

test('returns 401 for an empty login request', async ({ api }) => {
  const response = await api.login();
  expect(response.status()).toBe(401);
  expect(await response.json()).toMatchObject({ error: 'Invalid login request' });
});

test('rejects an unknown sort column without a server error', {
  annotation: {
    type: 'issue',
    description: 'Known bug TS-002: unknown sort column returns HTTP 500',
  },
}, async ({ api }) => {
  const response = await api.listProducts({ sort: 'bogus,asc' });
  const signatureMessage = 'TS-002 signature changed - bug fixed or new error?';
  expect(response.status(), signatureMessage).toBe(500);
  expect(await response.json(), signatureMessage).toEqual({ message: 'Something went wrong' });

  test.fail();
  expect(response.status()).toBeLessThan(500);
});
