// The API doesn't return a currency; the store is in Palestine (ILS).
export const CURRENCY_SYMBOL = "₪";

const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

export function formatPrice(value: number) {
  return `${numberFormat.format(value)} ${CURRENCY_SYMBOL}`;
}

// Short card/slider copy. CSS line-clamp is stripped in the production build.
export function previewText(text: string | null | undefined, maxChars = 140): string | null {
  if (!text) return null;
  const compact = text.replace(/\s+/g, " ").trim();
  if (!compact) return null;
  if (compact.length <= maxChars) return compact;
  const cut = compact.slice(0, maxChars).trimEnd();
  const safe = cut.replace(/\s+\S*$/, "") || cut;
  return `${safe}…`;
}
