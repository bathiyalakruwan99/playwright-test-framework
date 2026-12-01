export function parsePrice(text: string): number {
  const value = text.trim();
  const price = Number(value.slice(1).replace(/,/g, ''));

  if (!/^\$(?:\d+|\d{1,3}(?:,\d{3})+)\.\d{2}$/.test(value) || !Number.isFinite(price)) {
    throw new Error(`Invalid price text: ${JSON.stringify(text)}`);
  }

  return price;
}

export function toCents(n: number): number {
  return Math.round(n * 100);
}

export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
