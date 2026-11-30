"use server";

import { getProduct } from "@/lib/api";

// Full product (options + variants) for the variant popup on product cards
export async function loadProductDetail(storeSlug: string, slug: string) {
  if (typeof storeSlug !== "string" || !storeSlug || storeSlug.length > 200) return null;
  if (typeof slug !== "string" || !slug || slug.length > 300) return null;
  return getProduct(storeSlug, slug);
}
