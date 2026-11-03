"use client";

import { createContext, useContext, useMemo } from "react";

type OfferTargets = { productIds: string[]; categoryIds: string[] };

const OfferTargetsContext = createContext<{ products: Set<string>; categories: Set<string> }>({
  products: new Set(),
  categories: new Set(),
});

// Products and categories covered by the store's active offers, so any
// product card can tell whether it is part of an offer
export default function OfferProductsProvider({
  productIds,
  categoryIds,
  children,
}: OfferTargets & { children: React.ReactNode }) {
  const value = useMemo(
    () => ({ products: new Set(productIds), categories: new Set(categoryIds) }),
    [productIds, categoryIds],
  );
  return <OfferTargetsContext.Provider value={value}>{children}</OfferTargetsContext.Provider>;
}

export function useInOffer(productId: string, categoryId: string | null) {
  const { products, categories } = useContext(OfferTargetsContext);
  return products.has(productId) || (categoryId != null && categories.has(categoryId));
}
