import type { BrowserContext } from '@playwright/test';

const origins = new WeakMap<BrowserContext, string>();

export function setBrowserStateOrigin(context: BrowserContext, baseURL: string | undefined): void {
  if (baseURL !== undefined) {
    origins.set(context, new URL(baseURL).origin);
  }
}

export async function signInWithToken(context: BrowserContext, token: string): Promise<void> {
  await context.addInitScript(({ origin, token }) => {
    if (window.top !== window || location.origin !== origin) return;
    localStorage.setItem('auth-token', token);
  }, { origin: origins.get(context), token });
}

export async function useCart(context: BrowserContext, cartId: string, quantity: number): Promise<void> {
  await context.addInitScript(({ origin, cartId, quantity }) => {
    if (window.top !== window || location.origin !== origin) return;
    sessionStorage.setItem('cart_id', cartId);
    sessionStorage.setItem('cart_quantity', String(quantity));
  }, { origin: origins.get(context), cartId, quantity });
}
