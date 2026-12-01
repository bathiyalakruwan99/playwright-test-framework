import type { BrowserContext } from '@playwright/test';

export async function signInWithToken(context: BrowserContext, token: string): Promise<void> {
  await context.addInitScript((token) => {
    localStorage.setItem('auth-token', token);
  }, token);
}

export async function useCart(context: BrowserContext, cartId: string, quantity: number): Promise<void> {
  await context.addInitScript(({ cartId, quantity }) => {
    sessionStorage.setItem('cart_id', cartId);
    sessionStorage.setItem('cart_quantity', String(quantity));
  }, { cartId, quantity });
}
