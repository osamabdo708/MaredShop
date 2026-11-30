import JsonLd from "@/components/JsonLd";
import { itemListJsonLd } from "@/lib/seo";
import { productPath } from "@/lib/paths";
import PageHero from "@/components/PageHero";
import Breadcrumb from "@/components/Breadcrumb";
import type { Metadata } from "next";
import Link from "next/link";
import {
  getAllMarketStores,
  getCatalog,
  getWholesaleCatalog,
  getMainCategories,
  type CatalogQuery,
  type MarketStore,
  type ProductSort,
} from "@/lib/api";
import SortSelect from "@/components/SortSelect";
import FilterCard from "@/components/shop/FilterCard";
import InfiniteProducts from "@/components/shop/InfiniteProducts";
import SafeImage from "@/components/SafeImage";
import { StoreIcon } from "@/components/icons";
import { categoryIcon } from "@/components/market/categoryIcon";
import { buildShopHref, type ShopParams } from "@/lib/shop-href";
import { PAGE_SIZE, SECTIONS, SORTS, pick } from "@/lib/shop-options";
import { pageMetadata } from "@/lib/seo";
import { getLocale, getT } from "@/lib/i18n/server";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function readParams(sp: Record<string, string | string[] | undefined>): ShopParams {
  return {
    q: first(sp.q)?.trim().slice(0, 200) || undefined,
    main_category_id: first(sp.main_category_id) || undefined,
    store: first(sp.store) || undefined,
    section: pick(first(sp.section), SECTIONS),
    sort: pick(first(sp.sort), SORTS),
    wholesale: first(sp.wholesale) === "1" || undefined,
  };
}

function toQuery(params: ShopParams): CatalogQuery {
  return {
    q: params.q,
    main_category_id: params.main_category_id,
    store_id: params.store,
    section: params.section,
    sort: params.sort,
  };
}

const orEmpty = <T,>(promise: Promise<T[]>) =>
  promise.catch((err) => {
    console.error(err);
    return [] as T[];
  });

async function filterData() {
  return Promise.all([
    orEmpty(getMainCategories().then((c) => c.items)),
    orEmpty(getAllMarketStores()),
  ]);
}

function titleFor(
  params: ShopParams,
  t: Awaited<ReturnType<typeof getT>>,
  categoryName?: string,
  storeName?: string,
) {
  if (params.q) return t("shop.searchResults", { q: params.q });
  const section =
    params.section && params.section !== "all" ? t(`section.${params.section}` as const) : undefined;
  const parts = [params.wholesale ? t("nav.wholesale") : undefined, section, categoryName, storeName].filter(Boolean);
  return parts.length ? parts.join(" · ") : t("shop.allMarket");
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = readParams(await searchParams);
  const [locale, t, [categories, stores]] = await Promise.all([getLocale(), getT(), filterData()]);
  const category = categories.find((c) => c.id === params.main_category_id);
  const store = stores.find((s) => s.slug === params.store);
  const title = titleFor(params, t, category?.name, store?.name);
  const images = await getCatalog({ ...toQuery(params), limit: 4 })
    .then((r) => r.items.map((p) => p.image_url))
    .catch(() => []);

  return pageMetadata({
    locale,
    title,
    description: t("shop.metaMarket", { title }),
    path: buildShopHref({ main_category_id: params.main_category_id, store: params.store, section: params.section, wholesale: params.wholesale }),
    images,
    imageAlt: title,
    noindex: Boolean(params.q || (params.sort && params.sort !== "newest")),
  });
}

export default async function MarketShopPage({ searchParams }: { searchParams: SearchParams }) {
  const params = readParams(await searchParams);
  const [t, [categories, stores], products] = await Promise.all([
    getT(),
    filterData(),
    (params.wholesale ? getWholesaleCatalog : getCatalog)({ ...toQuery(params), page: 1, limit: PAGE_SIZE }).catch((err) => {
      console.error(err);
      return null;
    }),
  ]);

  const category = categories.find((c) => c.id === params.main_category_id);
  const store: MarketStore | undefined = stores.find((s) => s.slug === params.store);
  const pageTitle = titleFor(params, t, category?.name, store?.name);
  const items = products?.items ?? [];
  const pagination = products?.pagination;
  const activeSection = products?.filters.section ?? params.section ?? "all";
  const activeSort = products?.filters.sort ?? params.sort ?? "newest";
  const sortHrefs = Object.fromEntries(
    SORTS.map((o) => [o.value, buildShopHref(params, { sort: o.value })]),
  ) as Record<ProductSort, string>;
  const hasFilters = Boolean(params.q || params.main_category_id || params.store || params.wholesale);

  return (
    <main className="shop">
      {items.length > 0 && (
        <JsonLd
          data={itemListJsonLd(
            pageTitle,
            items.map((p) => ({ name: p.name, path: productPath(p.store.slug, p.slug), image: p.image_url })),
          )}
        />
      )}
      <PageHero
        crumbsOnly
        crumbs={
          category || params.q || params.store || params.wholesale || (params.section && params.section !== "all")
            ? [{ label: t("nav.allProducts"), href: "/shop" }, { label: pageTitle }]
            : [{ label: t("nav.allProducts") }]
        }
        title={pageTitle}
        lead={t("shop.marketLead")}
        meta={pagination ? t("common.products", { n: pagination.total }) : undefined}
      />

      <div className="container">
        {categories.length > 0 && (
          <nav className="cat-chips" aria-label={t("home.mainCategories")}>
            <Link
              href={buildShopHref(params, { main_category_id: undefined })}
              className={`cat-chip${!params.main_category_id ? " cat-chip--active" : ""}`}
            >
              {t("shop.allCategories")}
            </Link>
            {categories
              .filter((c) => c.product_count > 0 || c.id === params.main_category_id)
              .map((c) => {
                const active = c.id === params.main_category_id;
                return (
                  <Link
                    key={c.id}
                    href={buildShopHref(params, { main_category_id: active ? undefined : c.id })}
                    className={`cat-chip${active ? " cat-chip--active" : ""}`}
                    aria-current={active ? "true" : undefined}
                  >
                    <span aria-hidden>{categoryIcon(c.slug, c.name)}</span>
                    {c.name}
                    <span className="cat-chip__count">{c.product_count}</span>
                  </Link>
                );
              })}
          </nav>
        )}

        <div className="shop__layout">
          <aside className="shop__sidebar">
            <FilterCard summary={t("shop.filters")}>
              <div className="filter-card__group">
                <h2 className="filter-card__title">{t("shop.saleType")}</h2>
                <ul className="filter-list">
                  <li>
                    <Link
                      href={buildShopHref(params, { wholesale: undefined })}
                      className={`filter-link${!params.wholesale ? " filter-link--active" : ""}`}
                    >
                      <span className="filter-link__name">{t("shop.retailAll")}</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={buildShopHref(params, { wholesale: true })}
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
                          href={buildShopHref(params, { section: sec.value })}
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

              {stores.length > 0 && (
                <div className="filter-card__group">
                  <h2 className="filter-card__title">{t("shop.stores")}</h2>
                  <ul className="filter-list">
                    <li>
                      <Link
                        href={buildShopHref(params, { store: undefined })}
                        className={`filter-link${!params.store ? " filter-link--active" : ""}`}
                      >
                        <span className="filter-link__name">{t("shop.allStores")}</span>
                      </Link>
                    </li>
                    {stores.map((s) => {
                      const active = s.slug === params.store;
                      return (
                        <li key={s.id}>
                          <Link
                            href={buildShopHref(params, { store: active ? undefined : s.slug })}
                            className={`filter-link filter-link--store${active ? " filter-link--active" : ""}`}
                            aria-current={active ? "true" : undefined}
                          >
                            <span className="filter-link__name">
                              <span className="filter-link__logo">
                                {s.logo_url ? (
                                  <SafeImage src={s.logo_url} alt="" width={24} height={24} className="filter-link__img" />
                                ) : (
                                  <StoreIcon size={14} />
                                )}
                              </span>
                              {s.name}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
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
                  <Link href={buildShopHref(params, { q: undefined })} className="tag">
                    {t("shop.tagSearch", { q: params.q })} <span aria-hidden>×</span>
                  </Link>
                )}
                {params.main_category_id && (
                  <Link href={buildShopHref(params, { main_category_id: undefined })} className="tag">
                    {t("shop.tagCategory", { name: category?.name ?? t("shop.selected") })} <span aria-hidden>×</span>
                  </Link>
                )}
                {params.wholesale && (
                  <Link href={buildShopHref(params, { wholesale: undefined })} className="tag">
                    {t("nav.wholesale")} <span aria-hidden>×</span>
                  </Link>
                )}
                {params.store && (
                  <Link href={buildShopHref(params, { store: undefined })} className="tag">
                    {t("shop.tagStore", { name: store?.name ?? params.store })} <span aria-hidden>×</span>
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
                <a href={buildShopHref(params)} className="btn btn--outline">
                  {t("common.retry")}
                </a>
              </div>
            ) : items.length > 0 ? (
              <InfiniteProducts
                key={buildShopHref(params)}
                initialItems={items}
                initialPage={pagination.page}
                initialHasMore={pagination.has_more}
                total={pagination.total}
                params={params}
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
  );
}
