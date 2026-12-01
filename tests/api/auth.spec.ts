import { expect, test } from '../../fixtures/test';
import { buildUser } from '../../test-data/users';

test('registers a user without returning the password', async ({ api }) => {
  const user = buildUser();
  const response = await api.register(user);

  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body).toMatchObject({
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
  });
  expect(body.id).toBeDefined();
  expect(body).not.toHaveProperty('password');
});

test('login returns a bearer token', async ({ api, registeredUser }) => {
  const { user } = registeredUser;
  const response = await api.login(user.email, user.password);

  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    access_token: expect.stringMatching(/\S/),
    token_type: 'bearer',
    expires_in: expect.any(Number),
  });
});

test('users/me returns the registered email with a token', async ({ api, registeredUser }) => {
  const { user } = registeredUser;
  const login = await api.login(user.email, user.password);
  expect(login.status()).toBe(200);
  const { access_token } = await login.json();
  expect(access_token).toEqual(expect.stringMatching(/\S/));

  const response = await api.me(access_token);

  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ email: user.email });
});

test('users/me returns 401 without a token', async ({ api }) => {
  const response = await api.me();

  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ message: 'Unauthorized' });
});

test('login returns 401 for a wrong password', async ({ api, registeredUser }) => {
  const { user } = registeredUser;
  const response = await api.login(user.email, `${user.password}x`);

  expect(response.status()).toBe(401);
});

test('registration returns 409 for a duplicate email', async ({ api, registeredUser }) => {
  const response = await api.register(registeredUser.user);

  expect(response.status()).toBe(409);
  expect(await response.json()).toEqual({
    email: ['A customer with this email address already exists.'],
  });
});

test('registration returns 422 with four weak password messages', async ({ api }) => {
  const response = await api.register(buildUser({ password: 'short' }));

  expect(response.status()).toBe(422);
  const { password } = await response.json();
  expect(password).toEqual(expect.arrayOf(expect.any(String)));
  expect(password).toHaveLength(4);
});
