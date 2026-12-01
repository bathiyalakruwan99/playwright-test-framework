import type { BrowserContext } from '@playwright/test';

const origins = new WeakMap<BrowserContext, string>();

export function setBrowserStateOrigin(context: BrowserContext, baseURL: string | undefined): void {
  if (baseURL !== undefined) {
    origins.set(context, new URL(baseURL).origin);
  }
}

// The init-script functions below run inside the browser, before the page's own scripts, on every
// page and frame. They cannot see Node variables, so values are passed in as the second argument.
// Each script writes storage only in the top-level page of the app's origin (not in iframes or
// on other sites).

export async function signInWithToken(context: BrowserContext, token: string): Promise<void> {
  const origin = origins.get(context);
  await context.addInitScript(({ origin, token }) => {
    const isTopFrame = window.top === window;
    if (!isTopFrame || location.origin !== origin) return;
    localStorage.setItem('auth-token', token);
  }, { origin, token });
}

export async function useCart(context: BrowserContext, cartId: string, quantity: number): Promise<void> {
  const origin = origins.get(context);
  await context.addInitScript(({ origin, cartId, quantity }) => {
    const isTopFrame = window.top === window;
    if (!isTopFrame || location.origin !== origin) return;
    sessionStorage.setItem('cart_id', cartId);
    sessionStorage.setItem('cart_quantity', String(quantity));
  }, { origin, cartId, quantity });
}
