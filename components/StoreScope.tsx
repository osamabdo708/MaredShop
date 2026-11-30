"use client";

import { createContext, useContext } from "react";
import type { Product, StoreRef } from "@/lib/api";

export type Channels = { whatsapp: string | null; telegram: string | null };

/** The vendor store a page (or popup) belongs to */
export type StoreScope = StoreRef & { channels: Channels };

const StoreScopeContext = createContext<StoreScope | null>(null);

export default function StoreScopeProvider({
  store,
  children,
}: {
  store: StoreScope;
  children: React.ReactNode;
}) {
  return <StoreScopeContext.Provider value={store}>{children}</StoreScopeContext.Provider>;
}

export function useStoreScope() {
  return useContext(StoreScopeContext);
}

/** The store a product comes from: its own `store` (catalog) or the current store page */
export function useProductStore(product: Pick<Product, "store">): StoreRef | null {
  const scope = useStoreScope();
  return product.store ?? scope ?? null;
}
