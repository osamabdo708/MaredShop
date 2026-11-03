// The API doesn't return a currency; the store is in Palestine (ILS).
export const CURRENCY_SYMBOL = "₪";

const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

export function formatPrice(value: number) {
  return `${numberFormat.format(value)} ${CURRENCY_SYMBOL}`;
}
