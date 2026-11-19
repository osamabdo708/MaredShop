import type { Metadata } from "next";
import {
  getBanners,
  getBrands,
  getCategories,
  getOffers,
  getPosts,
  getProducts,
  getStore,
  type CategoryNode,
} from "@/lib/api";
import { buildShopHref } from "@/lib/shop-href";
import { pageMetadata, storeJsonLd } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import JsonLd from "@/components/JsonLd";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Footer from "@/components/Footer";
import CategoriesSection from "@/components/home/CategoriesSection";
import BrandsSection from "@/components/home/BrandsSection";
import ProductSection from "@/components/home/ProductSection";
import OffersSection from "@/components/home/OffersSection";
import PostsSection from "@/components/home/PostsSection";
import { BannerSlider, BottomBanner, InlineBanners, popupBanner } from "@/components/home/Banners";
import PopupBanner from "@/components/home/PopupBanner";
import { getLocale, getT } from "@/lib/i18n/server";

const RAIL_SIZE = 12;

export async function generateMetadata(): Promise<Metadata> {
  const [store, locale] = await Promise.all([getStore(), getLocale()]);
  // "Name | first line of the description"
  const tagline = store.description?.split("\n").map((l) => l.trim()).find(Boolean);
  return pageMetadata({
    store,
    locale,
    absoluteTitle: tagline ? `${store.name} | ${tagline}` : store.name,
    description: store.description,
    path: "/",
    images: [store.hero_background?.type === "image" ? store.hero_background.url : null],
  });
}

// A failing section shouldn't take the whole home page down
function orNull<T>(promise: Promise<T>) {
  return promise.catch((err) => {
    console.error(err);
    return null;
  });
}

function hasProducts(node: CategoryNode): boolean {
  return node.product_count > 0 || node.children.some(hasProducts);
}

export default async function HomePage() {
  const t = await getT();
  const [store, offers, posts, banners, categories, brands, latest, topSelling, topRated] = await Promise.all([
    getStore(),
    orNull(getOffers()),
    orNull(getPosts(RAIL_SIZE)),
    orNull(getBanners()),
    orNull(getCategories()),
    orNull(getBrands()),
    orNull(getProducts({ sort: "newest", limit: RAIL_SIZE })),
    orNull(getProducts({ section: "top-selling", limit: RAIL_SIZE })),
    orNull(getProducts({ section: "top-reviewed", limit: RAIL_SIZE })),
  ]);

  // One product rail per main category, loaded in parallel
  const mainCategories = (categories?.tree ?? []).filter(hasProducts);
  const categoryRails = await Promise.all(
    mainCategories.map(async (category) => ({
      category,
      products: (await orNull(getProducts({ category_id: category.id, limit: RAIL_SIZE })))?.items ?? [],
    })),
  );
  const popup = banners ? popupBanner(banners.items) : null;

  return (
    <>
      <Header store={store} />
      <main>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              storeJsonLd(store),
              {
                "@type": "WebSite",
                "@id": `${SITE_URL}/#website`,
                url: SITE_URL,
                name: store.name,
                inLanguage: "ar",
                publisher: { "@id": `${SITE_URL}/#store` },
                // Lets search engines show a search box for the store
                potentialAction: {
                  "@type": "SearchAction",
                  target: {
                    "@type": "EntryPoint",
                    urlTemplate: `${SITE_URL}/shop?q={search_term_string}`,
                  },
                  "query-input": "required name=search_term_string",
                },
              },
            ],
          }}
        />
        {popup && <PopupBanner banner={popup} />}
        <Hero store={store} />

        <div id="explore">
          {offers && <OffersSection offers={offers.items} />}

          {posts && <PostsSection posts={posts.items} />}

          {categories && <CategoriesSection tree={categories.tree} />}

          {latest && (
            <ProductSection
              title={t("home.latest")}
              subtitle={t("home.latestSubtitle")}
              href="/shop"
              products={latest.items}
              store={store}
            />
          )}

          {banners && <BannerSlider banners={banners.items} />}

          {brands && <BrandsSection brands={brands.items} />}

          {topSelling && (
            <ProductSection
              title={t("home.topSelling")}
              subtitle={t("home.topSellingSubtitle")}
              href="/shop?section=top-selling"
              products={topSelling.items}
              store={store}
            />
          )}

          {banners && <InlineBanners banners={banners.items} />}

          {topRated && (
            <ProductSection
              title={t("home.topRated")}
              subtitle={t("home.topRatedSubtitle")}
              href="/shop?section=top-reviewed"
              products={topRated.items}
              store={store}
              tinted
            />
          )}

          {categoryRails.map(({ category, products }, i) => (
            <ProductSection
              key={category.id}
              title={category.name}
              subtitle={category.description ?? undefined}
              href={buildShopHref({}, { category_id: category.id })}
              products={products}
              store={store}
              // Alternate backgrounds, continuing after the tinted top-rated section
              tinted={i % 2 === 1}
            />
          ))}

          {banners && <BottomBanner banners={banners.items} />}
        </div>
      </main>
      <Footer store={store} />
    </>
  );
}
