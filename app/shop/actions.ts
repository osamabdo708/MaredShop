"use server";

import { getProducts } from "@/lib/api";
import { PAGE_SIZE, SECTIONS, SORTS, pick } from "@/lib/shop-options";
import type { ShopParams } from "@/lib/shop-href";

// Next page of shop results for infinite scroll. Inputs come from the
// browser, so only known filter values are passed on to the API.
export async function loadMoreProducts(params: ShopParams, page: number) {
  return getProducts({
    q: typeof params.q === "string" ? params.q.slice(0, 200) : undefined,
    category_id: typeof params.category_id === "string" ? params.category_id : undefined,
    brand_id: typeof params.brand_id === "string" ? params.brand_id : undefined,
    section: pick(params.section, SECTIONS),
    sort: pick(params.sort, SORTS),
    page: Math.max(1, Math.floor(Number(page)) || 1),
    limit: PAGE_SIZE,
  });
}
