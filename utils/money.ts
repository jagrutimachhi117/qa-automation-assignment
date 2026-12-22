/** Money is handled in whole cents, because 0.1 + 0.2 !== 0.3 in floating point. */
export function toCents(price: string): number {
  const match = /\$(\d+)\.(\d{2})/.exec(price);
  if (!match) throw new Error(`Not a price: "${price}"`);
  return Number(match[1]) * 100 + Number(match[2]);
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
