import type { Metadata } from "next";
import Link from "next/link";
import {
  getBrands,
  getCategories,
  getProducts,
  getStore,
  type ProductQuery,
  type ProductSort,
} from "@/lib/api";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SortSelect from "@/components/SortSelect";
import BrandFilter from "@/components/shop/BrandFilter";
import CategoryFilter from "@/components/shop/CategoryFilter";
import FilterCard from "@/components/shop/FilterCard";
import { buildShopHref, type ShopParams } from "@/lib/shop-href";
import { PAGE_SIZE, SECTIONS, SORTS, pick } from "@/lib/shop-options";
import InfiniteProducts from "@/components/shop/InfiniteProducts";
import { pageMetadata } from "@/lib/seo";
import { getLocale, getT } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/messages";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function readParams(sp: Record<string, string | string[] | undefined>): ShopParams {
  return {
    q: first(sp.q)?.trim() || undefined,
    category_id: first(sp.category_id) || undefined,
    brand_id: first(sp.brand_id) || undefined,
    section: pick(first(sp.section), SECTIONS),
    sort: pick(first(sp.sort), SORTS),
  };
}

// Page heading / title for the current filters, e.g. "عطور ديور" or "بحث: oud"
async function shopTitle(params: ShopParams, t: Translate) {
  if (params.q) {
    return {
      title: t("shop.searchResults", { q: params.q }),
      description: null,
      image: null,
      filtered: true,
    };
  }
  const [categories, brands] = await Promise.all([
    params.category_id ? getCategories().catch(() => null) : null,
    params.brand_id ? getBrands().catch(() => null) : null,
  ]);
  const category = categories?.items.find((c) => c.id === params.category_id);
  const brand = brands?.items.find((b) => b.id === params.brand_id);
  const section =
    params.section && params.section !== "all"
      ? t(`section.${params.section}` as const)
      : undefined;

  const parts = [section, category?.name, brand?.name].filter(Boolean);
  return {
    title: parts.length ? parts.join(" · ") : t("shop.title"),
    description: category?.description ?? null,
    filtered: parts.length > 0,
    // Share preview: the category picture or the brand logo when filtered
    image: category?.image_url ?? brand?.logo_url ?? null,
  };
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const params = readParams(await searchParams);
  const [store, locale, t] = await Promise.all([getStore(), getLocale(), getT()]);
  const { title, description, image, filtered } = await shopTitle(params, t);

  // Without a filter picture, preview the newest products
  const images = image
    ? [image]
    : await getProducts({ ...params, limit: 4 })
        .then((r) => r.items.map((p) => p.image_url))
        .catch(() => []);

  // Search results and re-sorted lists are thin duplicates: keep them out of
  // the index but let crawlers follow their links. Filters keep their own URL.
  const noindex = Boolean(params.q || (params.sort && params.sort !== "newest"));
  return pageMetadata({
    store,
    locale,
    title,
    description:
      description ??
      (filtered
        ? t("shop.metaFiltered", { title, store: store.name })
        : t("shop.metaAll", { store: store.name })),
    path: buildShopHref({
      category_id: params.category_id,
      brand_id: params.brand_id,
      section: params.section,
    }),
    images,
    imageAlt: title,
    noindex,
  });
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;

  const params = readParams(sp);
  const t = await getT();
  const { title: pageTitle } = await shopTitle(params, t);

  // Always start at page 1; further pages load on scroll
  const query: ProductQuery = { ...params, page: 1, limit: PAGE_SIZE };

  // A failing request shows a message instead of breaking the whole page
  const [store, products, categories, brands] = await Promise.all([
    getStore(),
    getProducts(query).catch((err) => {
      console.error(err);
      return null;
    }),
    getCategories().catch((err) => {
      console.error(err);
      return { items: [], tree: [] };
    }),
    getBrands().catch((err) => {
      console.error(err);
      return { items: [] };
    }),
  ]);

  const items = products?.items ?? [];
  const pagination = products?.pagination;
  const activeSection = products?.filters.section ?? params.section ?? "all";
  const activeSort = products?.filters.sort ?? params.sort ?? "newest";

  const brandName = params.brand_id
    ? brands.items.find((b) => b.id === params.brand_id)?.name
    : undefined;
  const categoryName = params.category_id
    ? categories.items.find((c) => c.id === params.category_id)?.name
    : undefined;

  const sortHrefs = Object.fromEntries(
    SORTS.map((s) => [s.value, buildShopHref(params, { sort: s.value })]),
  ) as Record<ProductSort, string>;

  const hasFilters = Boolean(params.q || params.brand_id || params.category_id);

  return (
    <>
      <Header store={store} variant="solid" />

      <main className="shop">
        <div className="container">
          <h1 className="sr-only">{pageTitle}</h1>
          <BrandFilter brands={brands.items} params={params} total={pagination?.total ?? 0} />

          <div className="shop__layout">
            <aside className="shop__sidebar">
              {/* Always open on desktop; closed by default on mobile */}
              <FilterCard summary={t("shop.filters")}>
                <div className="filter-card__group">
                  <h2 className="filter-card__title">{t("shop.sections")}</h2>
                  <nav aria-label={t("shop.sectionsLabel")}>
                    <ul className="filter-list">
                      {SECTIONS.map((s) => (
                        <li key={s.value}>
                          <Link
                            href={buildShopHref(params, { section: s.value })}
                            className={`filter-link${s.value === activeSection ? " filter-link--active" : ""}`}
                            aria-current={s.value === activeSection ? "page" : undefined}
                          >
                            <span className="filter-link__name">{t(`section.${s.value}` as const)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </div>

                {categories.tree.length > 0 && (
                  <div className="filter-card__group">
                    <h2 className="filter-card__title">{t("shop.categories")}</h2>
                    <CategoryFilter tree={categories.tree} params={params} />
                  </div>
                )}

                <div className="filter-card__group">
                  <SortSelect
                    options={SORTS.map((s) => ({ value: s.value, label: t(`sort.${s.value}` as const) }))}
                    value={activeSort}
                    hrefs={sortHrefs}
                  />
                </div>
              </FilterCard>
            </aside>

            <div className="shop__main">
              {hasFilters && (
                <div className="shop__active">
                  {params.q && (
                    <Link href={buildShopHref(params, { q: undefined })} className="tag">
                      {t("shop.tagSearch", { q: params.q })} <span aria-hidden>×</span>
                    </Link>
                  )}
                  {params.brand_id && (
                    <Link
                      href={buildShopHref(params, { brand_id: undefined })}
                      className="tag"
                    >
                      {t("shop.tagBrand", { name: brandName ?? t("shop.selected") })}{" "}
                      <span aria-hidden>×</span>
                    </Link>
                  )}
                  {params.category_id && (
                    <Link
                      href={buildShopHref(params, { category_id: undefined })}
                      className="tag"
                    >
                      {t("shop.tagCategory", { name: categoryName ?? t("shop.selected") })}{" "}
                      <span aria-hidden>×</span>
                    </Link>
                  )}
                  <Link href="/shop" className="shop__clear">
                    {t("shop.clearAll")}
                  </Link>
                </div>
              )}

              {!products || !pagination ? (
                <div className="shop__empty">
                  <p>{t("shop.loadError")}</p>
                  {/* Full reload so the request is made again */}
                  <a href={buildShopHref(params)} className="btn btn--outline">
                    {t("common.retry")}
                  </a>
                </div>
              ) : items.length > 0 ? (
                <InfiniteProducts
                  // A new filter combination starts a fresh list
                  key={buildShopHref(params)}
                  initialItems={items}
                  initialPage={pagination.page}
                  initialHasMore={pagination.has_more}
                  total={pagination.total}
                  params={params}
                  store={store}
                />
              ) : (
                <div className="shop__empty">
                  <p>{t("shop.empty")}</p>
                  {hasFilters && (
                    <Link href="/shop" className="btn btn--outline">
                      {t("shop.showAll")}
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer store={store} />
    </>
  );
}
