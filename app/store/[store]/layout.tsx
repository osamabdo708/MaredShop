import { notFound } from "next/navigation";
import {
  getCatalog,
  getCategories,
  getMainCategories,
  getOffers,
  getProducts,
  getStore,
  getWholesaleProducts,
  isStoreInMarket,
  type CategoryNode,
  type Offer,
} from "@/lib/api";
import { buildShopHref } from "@/lib/shop-href";
import type { HeaderCategory } from "@/components/store/StoreHeader";
import { isOfferRunning, offerProductIds } from "@/lib/offers";
import StoreScopeProvider from "@/components/StoreScope";
import OfferProductsProvider from "@/components/offers/OfferProductsProvider";
import FloatingActions from "@/components/FloatingActions";
import StoreHeader from "@/components/store/StoreHeader";
import { storePath } from "@/lib/paths";

type Params = Promise<{ store: string }>;

function hasProducts(node: CategoryNode): boolean {
  return node.product_count > 0 || node.children.some(hasProducts);
}

// Category chips for the store header: the store's own main categories, or —
// for stores that have none — the MaredShop categories its products are in.
async function storeCategories(slug: string, tree: CategoryNode[]): Promise<HeaderCategory[]> {
  const own = tree.filter(hasProducts);
  if (own.length > 0) {
    return own.map((c) => ({
      id: c.id,
      name: c.name,
      count: c.product_count,
      href: buildShopHref({}, { category_id: c.id }, storePath(slug)),
    }));
  }
  const main = await getMainCategories()
    .then((c) => c.items.filter((m) => m.product_count > 0))
    .catch(() => []);
  const counted = await Promise.all(
    main.map(async (m) => ({
      id: m.id,
      name: m.name,
      count: await getCatalog({ store_id: slug, main_category_id: m.id, limit: 1 })
        .then((r) => r.pagination.total)
        .catch(() => 0),
      href: buildShopHref({}, { store: slug, main_category_id: m.id }),
    })),
  );
  return counted.filter((c) => c.count > 0);
}

// Everything under /store/{slug}: the vendor's own storefront inside MaredShop
export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Params;
}) {
  const { store: slug } = await params;
  const storeSlug = decodeURIComponent(slug);
  const [store, offers, productCount, categories, wholesaleCount] = await Promise.all([
    getStore(storeSlug),
    getOffers(storeSlug)
      .then((o) => o.items)
      .catch(() => [] as Offer[]),
    getProducts(storeSlug, { limit: 1 })
      .then((p) => p.pagination.total)
      .catch(() => null),
    getCategories(storeSlug)
      .then((c) => c.tree)
      .catch(() => [] as CategoryNode[]),
    getWholesaleProducts(storeSlug, { limit: 1 })
      .then((p) => p.pagination.total)
      .catch(() => 0),
  ]);
  // Stores with "show in MaredShop" turned off have no pages here
  if (!store || !(await isStoreInMarket(store))) notFound();

  const headerCategories = await storeCategories(store.slug, categories);

  // What the running offers cover, for the offer badge on product cards
  const running = offers.filter((o) => isOfferRunning(o));
  const offerProducts = [...new Set(running.flatMap(offerProductIds))];
  const offerCategories = [...new Set(running.flatMap((o) => o.category_ids))];

  const channels = {
    whatsapp: store.channels?.buy_now?.whatsapp ?? null,
    telegram: store.channels?.buy_now?.telegram ?? null,
  };

  return (
    <StoreScopeProvider
      store={{ slug: store.slug, name: store.name, logo_url: store.logo_url, channels }}
    >
      <OfferProductsProvider productIds={offerProducts} categoryIds={offerCategories}>
        <StoreHeader
          store={store}
          productCount={productCount}
          offerCount={running.length}
          wholesaleCount={wholesaleCount}
          categories={headerCategories}
        />
        {children}
        <FloatingActions channels={channels} />
      </OfferProductsProvider>
    </StoreScopeProvider>
  );
}
