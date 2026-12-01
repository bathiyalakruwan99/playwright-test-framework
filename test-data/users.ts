import { randomBytes } from 'node:crypto';

interface Address {
  street: string;
  house_number: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
}

export interface User {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  address?: Address;
}

// The street and postcode are fictional, but the city must be a real one in the chosen country:
// POST /invoices rejects an order whose city "does not belong to the selected country" (422). The checkout's
// postcode lookup usually replaces the city, but it can finish after the address step is submitted.
export function buildAddress(): Address {
  return {
    street: 'Example Street',
    house_number: '12',
    city: 'Amsterdam',
    state: 'Noord-Holland',
    country: 'NL',
    postal_code: '1234AB',
  };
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
