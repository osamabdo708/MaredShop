import type { Metadata } from "next";
import {
  getBanners,
  getBrands,
  getCategories,
  getOffers,
  getPosts,
  getProducts,
  type CategoryNode,
} from "@/lib/api";
import { buildShopHref } from "@/lib/shop-href";
import { storePath } from "@/lib/paths";
import { loadStore } from "@/lib/store-page";
import { pageMetadata, storeJsonLd } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import BrandsSection from "@/components/home/BrandsSection";
import ProductSection from "@/components/home/ProductSection";
import OffersSection from "@/components/home/OffersSection";
import PostsSection from "@/components/home/PostsSection";
import { BannerSlider, BottomBanner, InlineBanners, popupBanner } from "@/components/home/Banners";
import PopupBanner from "@/components/home/PopupBanner";
import { getLocale, getT } from "@/lib/i18n/server";

const RAIL_SIZE = 12;

type Params = Promise<{ store: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { store: slug } = await params;
  const [store, locale] = await Promise.all([loadStore(slug), getLocale()]);
  // "Name | first line of the description"
  const tagline = store.description?.split("\n").map((l) => l.trim()).find(Boolean);
  return pageMetadata({
    store,
    locale,
    title: tagline ? `${store.name} — ${tagline}` : store.name,
    description: store.description,
    path: storePath(store.slug),
    images: [store.hero_background?.type === "image" ? store.hero_background.url : null, store.logo_url],
  });
}

// A failing section shouldn't take the whole page down
function orNull<T>(promise: Promise<T>) {
  return promise.catch((err) => {
    console.error(err);
    return null;
  });
}

function hasProducts(node: CategoryNode): boolean {
  return node.product_count > 0 || node.children.some(hasProducts);
}

export default async function StoreHomePage({ params }: { params: Params }) {
  const { store: slug } = await params;
  const store = await loadStore(slug);
  const s = store.slug;
  const base = storePath(s);
  const t = await getT();
  const [offers, posts, banners, categories, brands, latest, topSelling, topRated] = await Promise.all([
    orNull(getOffers(s)),
    orNull(getPosts(s, RAIL_SIZE)),
    orNull(getBanners(s)),
    orNull(getCategories(s)),
    orNull(getBrands(s)),
    orNull(getProducts(s, { sort: "newest", limit: RAIL_SIZE })),
    orNull(getProducts(s, { section: "top-selling", limit: RAIL_SIZE })),
    orNull(getProducts(s, { section: "top-reviewed", limit: RAIL_SIZE })),
  ]);

  // One product rail per main category, loaded in parallel
  const mainCategories = (categories?.tree ?? []).filter(hasProducts);
  const categoryRails = await Promise.all(
    mainCategories.map(async (category) => ({
      category,
      products: (await orNull(getProducts(s, { category_id: category.id, limit: RAIL_SIZE })))?.items ?? [],
    })),
  );
  const popup = banners ? popupBanner(banners.items) : null;

  return (
    <main>
      <JsonLd data={{ "@context": "https://schema.org", ...storeJsonLd(store, base) }} />
      {popup && <PopupBanner banner={popup} storeSlug={s} />}

      <div id="explore">
        {offers && <OffersSection offers={offers.items} storeSlug={s} />}

        {posts && <PostsSection posts={posts.items} storeSlug={s} />}

        {latest && (
          <ProductSection
            title={t("home.latest")}
            subtitle={t("home.latestSubtitle")}
            href={buildShopHref({}, {}, base)}
            products={latest.items}
            base={base}
          />
        )}

        {banners && <BannerSlider banners={banners.items} storeSlug={s} />}

        {brands && <BrandsSection brands={brands.items} base={base} />}

        {topSelling && (
          <ProductSection
            title={t("home.topSelling")}
            subtitle={t("home.topSellingSubtitle")}
            href={buildShopHref({}, { section: "top-selling" }, base)}
            products={topSelling.items}
            base={base}
          />
        )}

        {banners && <InlineBanners banners={banners.items} storeSlug={s} />}

        {topRated && (
          <ProductSection
            title={t("home.topRated")}
            subtitle={t("home.topRatedSubtitle")}
            href={buildShopHref({}, { section: "top-reviewed" }, base)}
            products={topRated.items}
            base={base}
            tinted
          />
        )}

        {categoryRails.map(({ category, products }, i) => (
          <ProductSection
            key={category.id}
            title={category.name}
            subtitle={category.description ?? undefined}
            href={buildShopHref({}, { category_id: category.id }, base)}
            products={products}
            base={base}
            tinted={i % 2 === 1}
          />
        ))}

        {banners && <BottomBanner banners={banners.items} storeSlug={s} />}
      </div>
    </main>
  );
}
