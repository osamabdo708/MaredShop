import { cache } from "react";
import { notFound } from "next/navigation";
import { getStore, isStoreInMarket } from "./api";

/** The store of a /store/{slug} page (404 when it doesn't exist) */
export const loadStore = cache(async (slug: string) => {
  const store = await getStore(decodeURIComponent(slug));
  // Hidden from MaredShop ("show in MaredShop" off) → no store pages here
  if (!store || !(await isStoreInMarket(store))) notFound();
  return store;
});
