import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { User } from '../test-data/users';

export type ProductSort = 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc';

export type ProductListParams = {
  page: number;
  sort?: ProductSort;
  between?: `price,${number},${number}`;
  by_category?: string;
  by_brand?: string;
  is_rental?: boolean;
};

export type ProductPage = {
  data: { id: string; name: string; price: number }[];
  total: number;
  per_page: number;
  last_page: number;
  current_page: number;
};

export type Category = { id: string; name: string };
export type CategoryTree = (Category & { sub_categories: Category[] })[];

export class ToolshopApi {
  constructor(
    private readonly request: APIRequestContext,
    private readonly baseURL = process.env.API_URL ?? 'https://api.practicesoftwaretesting.com',
  ) {}

  getProducts(page: number): Promise<APIResponse> {
    const url = new URL('/products', this.baseURL);
    return this.request.get(url.href, { params: { page } });
  }

  listProducts(params: ProductListParams): Promise<APIResponse> {
    const url = new URL('/products', this.baseURL);
    return this.request.get(url.href, { params });
  }

  searchProducts(term: string): Promise<APIResponse> {
    const url = new URL('/products/search', this.baseURL);
    return this.request.get(url.href, { params: { q: term } });
  }

  categoryTree(): Promise<APIResponse> {
    const url = new URL('/categories/tree', this.baseURL);
    return this.request.get(url.href);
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
