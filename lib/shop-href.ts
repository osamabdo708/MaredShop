import type { ProductQuery } from "./api";

// Pages load on scroll, so the page number is never part of the URL
export type ShopParams = Omit<ProductQuery, "limit" | "page">;

// Builds a /shop URL from the current params, applying overrides
// (undefined removes a param). Defaults are left out to keep URLs clean.
export function buildShopHref(current: ShopParams, overrides: Partial<ShopParams> = {}) {
  const merged = { ...current, ...overrides };
  const params = new URLSearchParams();

  if (merged.q) params.set("q", merged.q);
  if (merged.category_id) params.set("category_id", merged.category_id);
  if (merged.brand_id) params.set("brand_id", merged.brand_id);
  if (merged.section && merged.section !== "all") params.set("section", merged.section);
  if (merged.sort && merged.sort !== "newest") params.set("sort", merged.sort);

  const qs = params.toString();
  return qs ? `/shop?${qs}` : "/shop";
}
