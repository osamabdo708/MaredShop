import type { MetadataRoute } from "next";
import {
  getAllMarketStores,
  getCatalog,
  getMainCategories,
  getOffers,
  getStore,
  type MarketStore,
  type Product,
  type StoreRef,
} from "@/lib/api";
import { isOfferRunning } from "@/lib/offers";
import { previewImageUrl } from "@/lib/media";
import { availablePolicies } from "@/lib/policies";
import { offerPath, productPath, storePath } from "@/lib/paths";
import { buildShopHref } from "@/lib/shop-href";
import { siteUrl } from "@/lib/site";

// Rebuilt at most once an hour
export const revalidate = 3600;

const PAGE = 100;
const MAX_PAGES = 50;

// Catalog products from every store (capped)
async function allCatalogProducts() {
  const first = await getCatalog({ limit: PAGE, page: 1 });
  const pages = Math.min(first.pagination.total_pages, MAX_PAGES);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) => getCatalog({ limit: PAGE, page: i + 2 })),
  );
  return [first, ...rest].flatMap((p) => p.items);
}

// A store's own pages: home, products, offers, each running offer and its policies
async function storeEntries(store: MarketStore): Promise<MetadataRoute.Sitemap> {
  const [details, offers] = await Promise.all([
    getStore(store.slug).catch(() => null),
    getOffers(store.slug)
      .then((o) => o.items.filter((offer) => isOfferRunning(offer)))
      .catch(() => []),
  ]);
  const base = storePath(store.slug);
  return [
    { url: siteUrl(base), changeFrequency: "daily", priority: 0.8, images: store.logo_url ? [store.logo_url] : undefined },
    { url: siteUrl(`${base}/shop`), changeFrequency: "daily", priority: 0.7 },
    { url: siteUrl(`${base}/offers`), changeFrequency: "weekly", priority: 0.6 },
    ...offers.map((offer) => {
      const image = previewImageUrl(offer);
      return {
        url: siteUrl(offerPath(store.slug, offer.id)),
        lastModified: new Date(offer.updated_at),
        changeFrequency: "weekly" as const,
        priority: 0.7,
        images: image ? [image] : undefined,
      };
    }),
    ...(details ? availablePolicies(details) : []).map((p) => ({
      url: siteUrl(`${base}${p.path}`),
      changeFrequency: "monthly" as const,
      priority: 0.3,
    })),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [stores, categories, products] = await Promise.all([
    getAllMarketStores().catch(() => []),
    getMainCategories()
      .then((c) => c.items)
      .catch(() => []),
    allCatalogProducts().catch(() => [] as (Product & { store: StoreRef })[]),
  ]);
  const now = new Date();

  return [
    { url: siteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: siteUrl("/stores"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: siteUrl("/shop"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: siteUrl("/offers"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: siteUrl("/shop?wholesale=1"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: siteUrl("/terms"), changeFrequency: "yearly", priority: 0.2 },
    { url: siteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    ...categories
      .filter((c) => c.product_count > 0)
      .map((c) => ({
        url: siteUrl(buildShopHref({}, { main_category_id: c.id })),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ...(await Promise.all(stores.map(storeEntries))).flat(),
    ...products.map((product) => ({
      url: siteUrl(productPath(product.store.slug, product.slug)),
      lastModified: new Date(product.created_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images: product.image_url ? [product.image_url] : undefined,
    })),
  ];
}
