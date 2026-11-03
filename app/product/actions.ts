"use server";

import { getProduct } from "@/lib/api";

// Full product (options + variants) for the variant popup on product cards
export async function loadProductDetail(slug: string) {
  if (typeof slug !== "string" || !slug || slug.length > 300) return null;
  return getProduct(slug);
}
