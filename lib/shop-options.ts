import type { ProductSection, ProductSort } from "./api";

// Labels come from the translations: section.<value> / sort.<value>
export const SECTIONS: { value: ProductSection }[] = [
  { value: "all" },
  { value: "discounted" },
  { value: "top-selling" },
  { value: "top-reviewed" },
];

export const SORTS: { value: ProductSort }[] = [
  { value: "newest" },
  { value: "price-asc" },
  { value: "price-desc" },
];

export const PAGE_SIZE = 24;

export function pick<T extends string>(
  value: string | undefined,
  allowed: readonly { value: T }[],
): T | undefined {
  return allowed.find((o) => o.value === value)?.value;
}
