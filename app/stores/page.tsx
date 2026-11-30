import JsonLd from "@/components/JsonLd";
import { itemListJsonLd } from "@/lib/seo";
import { storePath } from "@/lib/paths";
import PageHero from "@/components/PageHero";
import Breadcrumb from "@/components/Breadcrumb";
import type { Metadata } from "next";
import Link from "next/link";
import { getMarketStores } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import StoreCard from "@/components/market/StoreCard";
import StoresSearch from "@/components/market/StoresSearch";
import { getLocale, getT } from "@/lib/i18n/server";

const PAGE_SIZE = 24;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function readParams(sp: Record<string, string | string[] | undefined>) {
  return {
    q: first(sp.q)?.trim().slice(0, 100) || undefined,
    page: Math.max(1, Math.floor(Number(first(sp.page))) || 1),
  };
}

function storesHref(q: string | undefined, page: number) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/stores?${qs}` : "/stores";
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { q, page } = readParams(await searchParams);
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  return pageMetadata({
    locale,
    title: q ? t("stores.searchTitle", { q }) : t("stores.title"),
    description: t("stores.meta"),
    path: storesHref(undefined, page),
    noindex: Boolean(q),
  });
}

export default async function StoresPage({ searchParams }: { searchParams: SearchParams }) {
  const { q, page } = readParams(await searchParams);
  const t = await getT();
  const result = await getMarketStores({ q, page, limit: PAGE_SIZE }).catch((err) => {
    console.error(err);
    return null;
  });

  return (
    <main className="stores-page">
      {result && result.items.length > 0 && (
        <JsonLd
          data={itemListJsonLd(
            t("stores.title"),
            result.items.map((s) => ({ name: s.name, path: storePath(s.slug), image: s.logo_url })),
          )}
        />
      )}
      <PageHero
        crumbs={[{ label: t("stores.title") }]}
        title={t("stores.title")}
        lead={t("stores.lead")}
      >
        <StoresSearch initial={q ?? ""} />
      </PageHero>

      <div className="container">
        {!result ? (
          <div className="shop__empty">
            <p>{t("shop.loadError")}</p>
            <a href={storesHref(q, page)} className="btn btn--outline">
              {t("common.retry")}
            </a>
          </div>
        ) : result.items.length === 0 ? (
          <div className="shop__empty">
            <p>{q ? t("stores.noResults", { q }) : t("stores.empty")}</p>
            {q && (
              <Link href="/stores" className="btn btn--outline">
                {t("stores.showAll")}
              </Link>
            )}
          </div>
        ) : (
          <>
            <p className="stores-page__count">{t("stores.count", { n: result.pagination.total })}</p>
            <div className="store-grid">
              {result.items.map((store) => (
                <StoreCard key={store.id} store={store} />
              ))}
            </div>
            {result.pagination.total_pages > 1 && (
              <nav className="pager" aria-label={t("stores.pages")}>
                {page > 1 && (
                  <Link href={storesHref(q, page - 1)} className="btn btn--outline">
                    {t("common.previous")}
                  </Link>
                )}
                <span className="pager__info">
                  {page} / {result.pagination.total_pages}
                </span>
                {result.pagination.has_more && (
                  <Link href={storesHref(q, page + 1)} className="btn btn--outline">
                    {t("common.next")}
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  );
}
