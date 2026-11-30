"use server";

import { getCatalog, getProducts, getWholesaleCatalog, getWholesaleProducts } from "@/lib/api";
import { PAGE_SIZE, SECTIONS, SORTS, pick } from "@/lib/shop-options";
import type { ShopParams } from "@/lib/shop-href";

const str = (value: unknown, max = 200) =>
  typeof value === "string" && value ? value.slice(0, max) : undefined;
const pageOf = (page: number) => Math.max(1, Math.floor(Number(page)) || 1);

// Next page of a store's shop results for infinite scroll. Inputs come from
// the browser, so only known filter values are passed on to the API.
export async function loadMoreProducts(storeSlug: string, params: ShopParams, page: number) {
  return (params.wholesale === true ? getWholesaleProducts : getProducts)(String(storeSlug).slice(0, 200), {
    q: str(params.q),
    category_id: str(params.category_id),
    brand_id: str(params.brand_id),
    section: pick(params.section, SECTIONS),
    sort: pick(params.sort, SORTS),
    page: pageOf(page),
    limit: PAGE_SIZE,
  });
}

// Next page of the marketplace catalog (every store)
export async function loadMoreCatalog(params: ShopParams, page: number) {
  return (params.wholesale === true ? getWholesaleCatalog : getCatalog)({
    q: str(params.q),
    main_category_id: str(params.main_category_id),
    store_id: str(params.store),
    brand_id: str(params.brand_id),
    section: pick(params.section, SECTIONS),
    sort: pick(params.sort, SORTS),
    page: pageOf(page),
    limit: PAGE_SIZE,
  });
}
