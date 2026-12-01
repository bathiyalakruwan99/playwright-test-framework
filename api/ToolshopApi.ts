import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { User } from '../test-data/users';

export class ToolshopApi {
  constructor(
    private readonly request: APIRequestContext,
    private readonly baseURL = process.env.API_URL ?? 'https://api.practicesoftwaretesting.com',
  ) {}

  getProducts(page: number): Promise<APIResponse> {
    const url = new URL('/products', this.baseURL);
    return this.request.get(url.href, { params: { page } });
  }

  register(user: User): Promise<APIResponse> {
    const url = new URL('/users/register', this.baseURL);
    return this.request.post(url.href, { data: user });
  }

  login(email: string, password: string): Promise<APIResponse> {
    const url = new URL('/users/login', this.baseURL);
    return this.request.post(url.href, { data: { email, password } });
  }

  me(token?: string): Promise<APIResponse> {
    const url = new URL('/users/me', this.baseURL);
    return this.request.get(url.href, {
      headers: token === undefined ? undefined : { Authorization: `Bearer ${token}` },
    });
  }
}
