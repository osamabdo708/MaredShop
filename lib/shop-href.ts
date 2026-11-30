import type { ProductQuery } from "./api";

// Pages load on scroll, so the page number is never part of the URL.
// Store shops use category_id / brand_id; the marketplace shop uses
// main_category_id / store (a store slug).
export type ShopParams = Omit<ProductQuery, "limit" | "page"> & {
  main_category_id?: string;
  store?: string;
  /** Only products with built-in wholesale prices (marketplace shop) */
  wholesale?: boolean;
};

// Builds a shop URL from the current params, applying overrides
// (undefined removes a param). Defaults are left out to keep URLs clean.
// `base` is "" for the marketplace shop or a store path for a store's shop.
export function buildShopHref(
  current: ShopParams,
  overrides: Partial<ShopParams> = {},
  base = "",
) {
  const merged = { ...current, ...overrides };
  const params = new URLSearchParams();

  if (merged.q) params.set("q", merged.q);
  if (merged.main_category_id) params.set("main_category_id", merged.main_category_id);
  if (merged.store) params.set("store", merged.store);
  if (merged.wholesale) params.set("wholesale", "1");
  if (merged.category_id) params.set("category_id", merged.category_id);
  if (merged.brand_id) params.set("brand_id", merged.brand_id);
  if (merged.section && merged.section !== "all") params.set("section", merged.section);
  if (merged.sort && merged.sort !== "newest") params.set("sort", merged.sort);

  const qs = params.toString();
  return `${base}/shop${qs ? `?${qs}` : ""}`;
}
