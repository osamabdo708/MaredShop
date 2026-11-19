import type { MetadataRoute } from "next";
import {
  getAllProducts,
  getBrands,
  getCategories,
  getOffers,
  getStore,
  type Offer,
  type Product,
} from "@/lib/api";
import { isOfferRunning, offerHref } from "@/lib/offers";
import { previewImageUrl } from "@/lib/media";
import { buildShopHref } from "@/lib/shop-href";
import { siteUrl } from "@/lib/site";
import { availablePolicies } from "@/lib/policies";

// Rebuilt at most once an hour
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [store, products, offers, categories, brands] = await Promise.all([
    getStore().catch(() => null),
    getAllProducts().catch(() => [] as Product[]),
    getOffers()
      .then((o) => o.items)
      .catch(() => [] as Offer[]),
    getCategories()
      .then((c) => c.items)
      .catch(() => []),
    getBrands()
      .then((b) => b.items)
      .catch(() => []),
  ]);
  const now = new Date();

  return [
    { url: siteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: siteUrl("/shop"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: siteUrl("/offers"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    ...(store ? availablePolicies(store) : []).map((p) => ({
      url: siteUrl(p.path),
      changeFrequency: "monthly" as const,
      priority: 0.3,
    })),
    ...offers.filter((o) => isOfferRunning(o)).map((offer) => {
      const image = previewImageUrl(offer);
      return {
        url: siteUrl(offerHref(offer)),
        lastModified: new Date(offer.updated_at),
        changeFrequency: "weekly" as const,
        priority: 0.8,
        images: image ? [image] : undefined,
      };
    }),
    ...categories
      .filter((c) => c.product_count > 0)
      .map((c) => ({
        url: siteUrl(buildShopHref({}, { category_id: c.id })),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ...brands
      .filter((b) => b.product_count > 0)
      .map((b) => ({
        url: siteUrl(buildShopHref({}, { brand_id: b.id })),
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
    ...products.map((product) => ({
      url: siteUrl(`/product/${product.slug}`),
      lastModified: new Date(product.created_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images: product.image_url ? [product.image_url] : undefined,
    })),
  ];
}
