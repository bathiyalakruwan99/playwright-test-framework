import type { APIRequestContext, APIResponse } from '@playwright/test';

export class ToolshopApi {
  constructor(
    private readonly request: APIRequestContext,
    private readonly baseURL = process.env.API_URL ?? 'https://api.practicesoftwaretesting.com',
  ) {}

  getProducts(page: number): Promise<APIResponse> {
    const url = new URL('/products', this.baseURL);
    return this.request.get(url.href, { params: { page } });
  }
}
