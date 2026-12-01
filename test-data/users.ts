import { randomBytes } from 'node:crypto';

export interface User {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
}

export function buildUser(overrides: Partial<User> = {}): User {
  const suffix = randomBytes(5).toString('base64url').slice(0, 6).toLowerCase();

  return {
    first_name: 'Rowan',
    last_name: 'Testwood',
    email: `pw-${Date.now()}-${suffix}@example.com`,
    password: `Aa1!${randomBytes(12).toString('hex')}`,
    ...overrides,
  };
}
