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

  getProducts(page: number | string): Promise<APIResponse> {
    const url = new URL('/products', this.baseURL);
    return this.request.get(url.href, { params: { page } });
  }

  listProducts(params: ProductListParams): Promise<APIResponse>;
  listProducts(params: { page?: never; sort: string }): Promise<APIResponse>;
  listProducts(params: ProductListParams | { sort: string }): Promise<APIResponse> {
    const url = new URL('/products', this.baseURL);
    return this.request.get(url.href, { params });
  }

  getProduct(productId: string): Promise<APIResponse> {
    const url = new URL(`/products/${encodeURIComponent(productId)}`, this.baseURL);
    return this.request.get(url.href);
  }

  searchProducts(term: string): Promise<APIResponse> {
    const url = new URL('/products/search', this.baseURL);
    return this.request.get(url.href, { params: { q: term } });
  }

  categoryTree(): Promise<APIResponse> {
    const url = new URL('/categories/tree', this.baseURL);
    return this.request.get(url.href);
  }

  createCart(): Promise<APIResponse> {
    const url = new URL('/carts', this.baseURL);
    return this.request.post(url.href);
  }

  addToCart(cartId: string, productId: string, quantity: number): Promise<APIResponse> {
    const url = new URL(`/carts/${cartId}`, this.baseURL);
    return this.request.post(url.href, { data: { product_id: productId, quantity } });
  }

  getCart(cartId: string): Promise<APIResponse> {
    const url = new URL(`/carts/${cartId}`, this.baseURL);
    return this.request.get(url.href);
  }

  updateCartQuantity(cartId: string, productId: string, quantity: number): Promise<APIResponse> {
    const url = new URL(`/carts/${cartId}/product/quantity`, this.baseURL);
    return this.request.put(url.href, { data: { product_id: productId, quantity } });
  }

  removeFromCart(cartId: string, productId: string): Promise<APIResponse> {
    const url = new URL(`/carts/${cartId}/product/${productId}`, this.baseURL);
    return this.request.delete(url.href);
  }

  register(user: User | Record<string, never>): Promise<APIResponse> {
    const url = new URL('/users/register', this.baseURL);
    return this.request.post(url.href, { data: user });
  }

  login(email?: string, password?: string): Promise<APIResponse> {
    const url = new URL('/users/login', this.baseURL);
    return this.request.post(url.href, { data: { email, password } });
  }

  me(token?: string): Promise<APIResponse> {
    const url = new URL('/users/me', this.baseURL);
    return this.request.get(url.href, {
      headers: token === undefined ? undefined : { Authorization: `Bearer ${token}` },
    });
  }

  invoices(token?: string): Promise<APIResponse> {
    const url = new URL('/invoices', this.baseURL);
    return this.request.get(url.href, {
      headers: token === undefined ? undefined : { Authorization: `Bearer ${token}` },
    });
  }
}
