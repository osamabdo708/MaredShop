import JsonLd from "@/components/JsonLd";
import { itemListJsonLd } from "@/lib/seo";
import { productPath } from "@/lib/paths";
import PageHero from "@/components/PageHero";
import Breadcrumb from "@/components/Breadcrumb";
import StoreInfoCard from "@/components/store/StoreInfoCard";
import type { Metadata } from "next";
import Link from "next/link";
import {
  getBrands,
  getCategories,
  getProducts,
  getWholesaleProducts,
  type ProductQuery,
  type ProductSort,
} from "@/lib/api";
import { storePath } from "@/lib/paths";
import { loadStore } from "@/lib/store-page";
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
type Params = Promise<{ store: string }>;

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
    wholesale: first(sp.wholesale) === "1" || undefined,
  };
}

// Page heading / title for the current filters, e.g. "عطور ديور" or "بحث: oud"
async function shopTitle(storeSlug: string, params: ShopParams, t: Translate) {
  if (params.q) {
    return {
      title: t("shop.searchResults", { q: params.q }),
      description: null,
      image: null,
      filtered: true,
    };
  }
  const [categories, brands] = await Promise.all([
    params.category_id ? getCategories(storeSlug).catch(() => null) : null,
    params.brand_id ? getBrands(storeSlug).catch(() => null) : null,
  ]);
  const category = categories?.items.find((c) => c.id === params.category_id);
  const brand = brands?.items.find((b) => b.id === params.brand_id);
  const section =
    params.section && params.section !== "all"
      ? t(`section.${params.section}` as const)
      : undefined;

  const parts = [params.wholesale ? t("nav.wholesale") : undefined, section, category?.name, brand?.name].filter(Boolean);
  return {
    title: parts.length ? parts.join(" · ") : t("shop.title"),
    description: category?.description ?? null,
    filtered: parts.length > 0,
    // Share preview: the category picture or the brand logo when filtered
    image: category?.image_url ?? brand?.logo_url ?? null,
  };
}

export async function generateMetadata({
  params: routeParams,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<Metadata> {
  const params = readParams(await searchParams);
  const { store: slug } = await routeParams;
  const [store, locale, t] = await Promise.all([loadStore(slug), getLocale(), getT()]);
  const base = storePath(store.slug);
  const { title: rawTitle, description, image, filtered } = await shopTitle(store.slug, params, t);
  const title = `${rawTitle} — ${store.name}`;

  // Without a filter picture, preview the newest products
  const images = image
    ? [image]
    : await getProducts(store.slug, { ...params, limit: 4 })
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
    }, {}, base),
    images,
    imageAlt: title,
    noindex,
  });
}

export default async function ShopPage({
  params: routeParams,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const { store: slug } = await routeParams;
  const store = await loadStore(slug);
  const s = store.slug;
  const base = storePath(s);

  const params = readParams(sp);
  const t = await getT();
  const { title: pageTitle } = await shopTitle(s, params, t);

  // Always start at page 1; further pages load on scroll
  const { wholesale, ...apiParams } = params;
  const query: ProductQuery = { ...apiParams, page: 1, limit: PAGE_SIZE };

  // A failing request shows a message instead of breaking the whole page
  const [products, categories, brands] = await Promise.all([
    (wholesale ? getWholesaleProducts : getProducts)(s, query).catch((err) => {
      console.error(err);
      return null;
    }),
    getCategories(s).catch((err) => {
      console.error(err);
      return { items: [], tree: [] };
    }),
    getBrands(s).catch((err) => {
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
    SORTS.map((o) => [o.value, buildShopHref(params, { sort: o.value }, base)]),
  ) as Record<ProductSort, string>;

  const hasFilters = Boolean(params.q || params.brand_id || params.category_id || params.wholesale);

  return (
    <>
      <main className="shop">
        {items.length > 0 && (
          <JsonLd
            data={itemListJsonLd(
              pageTitle,
              items.map((p) => ({ name: p.name, path: productPath(s, p.slug), image: p.image_url })),
            )}
          />
        )}
        <PageHero
          crumbsOnly
          crumbs={[
            { label: t("nav.stores"), href: "/stores" },
            { label: store.name, href: base },
            { label: params.wholesale ? t("nav.wholesale") : t("nav.storeProducts") },
          ]}
          title={hasFilters || (params.section && params.section !== "all") ? pageTitle : t("store.productsTitle", { store: store.name })}
          lead={t("store.productsLead", { store: store.name })}
          meta={pagination ? t("common.products", { n: pagination.total }) : undefined}
        />
        <div className="container">
          <StoreInfoCard store={store} />
          <BrandFilter brands={brands.items} params={params} total={pagination?.total ?? 0} base={base} />

          <div className="shop__layout">
            <aside className="shop__sidebar">
              {/* Always open on desktop; closed by default on mobile */}
              <FilterCard summary={t("shop.filters")}>
                <div className="filter-card__group">
                  <h2 className="filter-card__title">{t("shop.saleType")}</h2>
                  <ul className="filter-list">
                    <li>
                      <Link
                        href={buildShopHref(params, { wholesale: undefined }, base)}
                        className={`filter-link${!params.wholesale ? " filter-link--active" : ""}`}
                      >
                        <span className="filter-link__name">{t("shop.retailAll")}</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href={buildShopHref(params, { wholesale: true }, base)}
                        className={`filter-link${params.wholesale ? " filter-link--active" : ""}`}
                        aria-current={params.wholesale ? "true" : undefined}
                      >
                        <span className="filter-link__name">{t("nav.wholesale")}</span>
                      </Link>
                    </li>
                  </ul>
                </div>

                <div className="filter-card__group">
                  <h2 className="filter-card__title">{t("shop.sections")}</h2>
                  <nav aria-label={t("shop.sectionsLabel")}>
                    <ul className="filter-list">
                      {SECTIONS.map((sec) => (
                        <li key={sec.value}>
                          <Link
                            href={buildShopHref(params, { section: sec.value }, base)}
                            className={`filter-link${sec.value === activeSection ? " filter-link--active" : ""}`}
                            aria-current={sec.value === activeSection ? "page" : undefined}
                          >
                            <span className="filter-link__name">{t(`section.${sec.value}` as const)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </div>

                {categories.tree.length > 0 && (
                  <div className="filter-card__group">
                    <h2 className="filter-card__title">{t("shop.categories")}</h2>
                    <CategoryFilter tree={categories.tree} params={params} base={base} />
                  </div>
                )}

                <div className="filter-card__group">
                  <SortSelect
                    options={SORTS.map((o) => ({ value: o.value, label: t(`sort.${o.value}` as const) }))}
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
                    <Link href={buildShopHref(params, { q: undefined }, base)} className="tag">
                      {t("shop.tagSearch", { q: params.q })} <span aria-hidden>×</span>
                    </Link>
                  )}
                  {params.brand_id && (
                    <Link
                      href={buildShopHref(params, { brand_id: undefined }, base)}
                      className="tag"
                    >
                      {t("shop.tagBrand", { name: brandName ?? t("shop.selected") })}{" "}
                      <span aria-hidden>×</span>
                    </Link>
                  )}
                  {params.wholesale && (
                    <Link href={buildShopHref(params, { wholesale: undefined }, base)} className="tag">
                      {t("nav.wholesale")} <span aria-hidden>×</span>
                    </Link>
                  )}
                  {params.category_id && (
                    <Link
                      href={buildShopHref(params, { category_id: undefined }, base)}
                      className="tag"
                    >
                      {t("shop.tagCategory", { name: categoryName ?? t("shop.selected") })}{" "}
                      <span aria-hidden>×</span>
                    </Link>
                  )}
                  <Link href={buildShopHref({}, {}, base)} className="shop__clear">
                    {t("shop.clearAll")}
                  </Link>
                </div>
              )}

              {!products || !pagination ? (
                <div className="shop__empty">
                  <p>{t("shop.loadError")}</p>
                  {/* Full reload so the request is made again */}
                  <a href={buildShopHref(params, {}, base)} className="btn btn--outline">
                    {t("common.retry")}
                  </a>
                </div>
              ) : items.length > 0 ? (
                <InfiniteProducts
                  // A new filter combination starts a fresh list
                  key={buildShopHref(params, {}, base)}
                  initialItems={items}
                  initialPage={pagination.page}
                  initialHasMore={pagination.has_more}
                  total={pagination.total}
                  params={params}
                  storeSlug={s}
                  base={base}
                />
              ) : (
                <div className="shop__empty">
                  <p>{t("shop.empty")}</p>
                  {hasFilters && (
                    <Link href={buildShopHref({}, {}, base)} className="btn btn--outline">
                      {t("shop.showAll")}
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
