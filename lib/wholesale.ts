import type { Product, ProductVariant, WholesaleTier } from "./api";

// Built-in product wholesale (quantity prices). Separate from store offers.

export function sortTiers(tiers: WholesaleTier[] | null | undefined): WholesaleTier[] {
  return [...(tiers ?? [])]
    .filter((t) => t.qty > 0 && t.unit_price > 0)
    .sort((a, b) => a.qty - b.qty);
}

/** The tiers that apply to a product, or to the chosen variant of one */
export function productTiers(
  product: Pick<Product, "has_wholesale" | "wholesale" | "has_variants">,
  variant?: Pick<ProductVariant, "id" | "wholesale_tiers"> | null,
): WholesaleTier[] {
  if (!product.has_wholesale || !product.wholesale) return [];
  const w = product.wholesale;
  if (variant) {
    if (variant.wholesale_tiers?.length) return sortTiers(variant.wholesale_tiers);
    const own = w.by_variant?.find((v) => v.id === variant.id);
    if (own) return sortTiers(own.tiers);
    return w.by_variant ? [] : sortTiers(w.tiers);
  }
  // Variant products: product-level tiers are only a preview until one is chosen
  return sortTiers(w.tiers);
}

/** Largest break whose quantity is reached */
export function tierFor(tiers: WholesaleTier[], qty: number): WholesaleTier | null {
  let match: WholesaleTier | null = null;
  for (const t of sortTiers(tiers)) if (qty >= t.qty) match = t;
  return match;
}

/** The next break above the current quantity, if any */
export function nextTier(tiers: WholesaleTier[], qty: number): WholesaleTier | null {
  return sortTiers(tiers).find((t) => t.qty > qty) ?? null;
}

/** Unit price for a quantity: the wholesale price when reached and cheaper */
export function wholesaleUnitPrice(tiers: WholesaleTier[] | undefined, qty: number, retail: number) {
  const tier = tiers?.length ? tierFor(tiers, qty) : null;
  return tier && tier.unit_price < retail ? { price: tier.unit_price, tier } : { price: retail, tier: null };
}

/** Lowest wholesale unit price, for "from …" labels on cards */
export function lowestWholesalePrice(product: Pick<Product, "has_wholesale" | "wholesale">) {
  if (!product.has_wholesale || !product.wholesale) return null;
  const all = [
    ...(product.wholesale.tiers ?? []),
    ...(product.wholesale.by_variant ?? []).flatMap((v) => v.tiers),
  ];
  const sorted = sortTiers(all).sort((a, b) => a.unit_price - b.unit_price);
  return sorted[0] ?? null;
}
