import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog, getMainCategories, getMarketStores } from "@/lib/api";
import { buildShopHref } from "@/lib/shop-href";
import { marketJsonLd, pageMetadata } from "@/lib/seo";
import { brandName } from "@/lib/brand";
import JsonLd from "@/components/JsonLd";
import { SellIcon } from "@/components/icons";
import ProductSection from "@/components/home/ProductSection";
import SectionHeader from "@/components/home/SectionHeader";
import ProductRail from "@/components/home/ProductRail";
import MarketHero from "@/components/market/MarketHero";
import StoreCard from "@/components/market/StoreCard";
import { getLocale, getT } from "@/lib/i18n/server";

const RAIL_SIZE = 12;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMetadata({
    locale,
    absoluteTitle: `${brandName(locale)} | ${locale === "en" ? "One marketplace, many stores" : locale === "he" ? "שוק אחד, הרבה חנויות" : "سوق واحد… متاجر كثيرة"}`,
    path: "/",
  });
}

// A failing section shouldn't take the whole page down
function orNull<T>(promise: Promise<T>) {
  return promise.catch((err) => {
    console.error(err);
    return null;
  });
}

export default async function MarketHomePage() {
  const t = await getT();
  const [stores, categories, latest, discounted, topSelling, topRated] = await Promise.all([
    orNull(getMarketStores({ limit: 12 })),
    orNull(getMainCategories()),
    orNull(getCatalog({ sort: "newest", limit: RAIL_SIZE })),
    orNull(getCatalog({ section: "discounted", limit: RAIL_SIZE })),
    orNull(getCatalog({ section: "top-selling", limit: RAIL_SIZE })),
    orNull(getCatalog({ section: "top-reviewed", limit: RAIL_SIZE })),
  ]);

  // A rail for each marketplace category that has products
  const withProducts = (categories?.items ?? []).filter((c) => c.product_count > 0);
  const categoryRails = await Promise.all(
    withProducts.map(async (category) => ({
      category,
      products: (await orNull(getCatalog({ main_category_id: category.id, limit: RAIL_SIZE })))?.items ?? [],
    })),
  );

  return (
    <main>
      <JsonLd data={marketJsonLd()} />
      <MarketHero
        categories={categories?.items ?? []}
        stores={stores?.items ?? []}
        storeCount={stores?.pagination.total ?? 0}
        productCount={latest?.pagination.total ?? 0}
        deal={discounted?.items[0] ?? null}
      />

      <div id="explore">
        {stores && stores.items.length > 0 && (
          <section className="home-section home-section--tinted">
            <div className="container">
              <SectionHeader
                title={t("home.stores")}
                subtitle={t("home.storesSubtitle", { n: stores.pagination.total })}
                href="/stores"
                linkLabel={t("home.allStores")}
              />
              <ProductRail>
                {stores.items.map((store) => (
                  <div key={store.id} className="rail__item rail__item--store">
                    <StoreCard store={store} />
                  </div>
                ))}
              </ProductRail>
            </div>
          </section>
        )}

        {latest && (
          <ProductSection
            title={t("home.latest")}
            subtitle={t("home.latestMarketSubtitle")}
            href="/shop"
            products={latest.items}
          />
        )}

        {discounted && (
          <ProductSection
            title={t("home.deals")}
            subtitle={t("home.dealsSubtitle")}
            href={buildShopHref({}, { section: "discounted" })}
            products={discounted.items}
            tinted
          />
        )}

        {topSelling && (
          <ProductSection
            title={t("home.topSelling")}
            subtitle={t("home.topSellingSubtitle")}
            href={buildShopHref({}, { section: "top-selling" })}
            products={topSelling.items}
          />
        )}

        {categoryRails.map(({ category, products }, i) => (
          <ProductSection
            key={category.id}
            title={category.name}
            href={buildShopHref({}, { main_category_id: category.id })}
            products={products}
            tinted={i % 2 === 0}
          />
        ))}

        {topRated && (
          <ProductSection
            title={t("home.topRated")}
            subtitle={t("home.topRatedSubtitle")}
            href={buildShopHref({}, { section: "top-reviewed" })}
            products={topRated.items}
          />
        )}

        <section className="home-section">
          <div className="container">
            <div className="seller-cta">
              <div>
                <h2 className="seller-cta__title">{t("market.sellerTitle")}</h2>
                <p className="seller-cta__text">{t("market.sellerText")}</p>
              </div>
              <Link href="https://mared.site/" className="btn btn--light btn--lg" target="_blank" rel="noopener noreferrer">
                <SellIcon size={20} />
                {t("footer.openStore")}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
