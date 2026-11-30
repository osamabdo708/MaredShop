import JsonLd from "@/components/JsonLd";
import { itemListJsonLd } from "@/lib/seo";
import PageHero from "@/components/PageHero";
import Breadcrumb from "@/components/Breadcrumb";
import type { Metadata } from "next";
import Link from "next/link";
import { getAllMarketStores, getOffers, type MarketStore, type Offer } from "@/lib/api";
import { isOfferRunning, offerDealLabel, offerHref, offerTypeLabel } from "@/lib/offers";
import { previewText } from "@/lib/format";
import { mediaRatioStyle, previewImageUrl, resolveMedia } from "@/lib/media";
import { storePath } from "@/lib/paths";
import { pageMetadata } from "@/lib/seo";
import MediaView from "@/components/MediaView";
import SafeImage from "@/components/SafeImage";
import OfferCountdown from "@/components/offers/OfferCountdown";
import { StoreIcon } from "@/components/icons";
import { getLocale, getT } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/messages";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type StoreOffer = { offer: Offer; store: MarketStore };

// Running offers of every MaredShop store, newest first
async function loadAllOffers() {
  const stores = await getAllMarketStores().catch((err) => {
    console.error(err);
    return [] as MarketStore[];
  });
  const perStore = await Promise.all(
    stores.map(async (store) => {
      const items = await getOffers(store.slug)
        .then((o) => o.items)
        .catch(() => [] as Offer[]);
      return items.filter((o) => isOfferRunning(o)).map((offer) => ({ offer, store }));
    }),
  );
  const all = perStore
    .flat()
    .sort((a, b) => Date.parse(b.offer.created_at) - Date.parse(a.offer.created_at));
  return { stores, all };
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function offersHref(store?: string) {
  return store ? `/offers?store=${encodeURIComponent(store)}` : "/offers";
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const storeSlug = first((await searchParams).store);
  const [t, locale, { all }] = await Promise.all([getT(), getLocale(), loadAllOffers()]);
  return pageMetadata({
    locale,
    title: t("marketOffers.title"),
    description: t("marketOffers.meta", { n: all.length }),
    path: offersHref(storeSlug),
    images: all.slice(0, 4).map(({ offer }) => previewImageUrl(offer)),
    noindex: Boolean(storeSlug),
  });
}

export default async function MarketOffersPage({ searchParams }: { searchParams: SearchParams }) {
  const storeSlug = first((await searchParams).store) || undefined;
  const [t, { all }] = await Promise.all([getT(), loadAllOffers()]);

  // Stores that have running offers, for the filter chips
  const counts = new Map<string, { store: MarketStore; n: number }>();
  for (const { store } of all) {
    const entry = counts.get(store.slug) ?? { store, n: 0 };
    entry.n += 1;
    counts.set(store.slug, entry);
  }
  const withOffers = [...counts.values()];
  const shown = storeSlug ? all.filter(({ store }) => store.slug === storeSlug) : all;

  return (
    <main className="offers-page market-offers">
      {shown.length > 0 && (
        <JsonLd
          data={itemListJsonLd(
            t("marketOffers.title"),
            shown.map(({ offer, store }) => ({ name: `${offer.name} — ${store.name}`, path: offerHref(offer, store.slug) })),
          )}
        />
      )}
      <PageHero
        crumbsOnly
        crumbs={[{ label: t("marketOffers.title") }]}
        title={t("marketOffers.title")}
        lead={t("marketOffers.lead")}
      />

      <div className="container">
        {withOffers.length > 1 && (
          <nav className="cat-chips" aria-label={t("shop.stores")}>
            <Link href={offersHref()} className={`cat-chip${!storeSlug ? " cat-chip--active" : ""}`}>
              {t("shop.allStores")}
              <span className="cat-chip__count">{all.length}</span>
            </Link>
            {withOffers.map(({ store, n }) => {
              const active = store.slug === storeSlug;
              return (
                <Link
                  key={store.id}
                  href={offersHref(active ? undefined : store.slug)}
                  className={`cat-chip${active ? " cat-chip--active" : ""}`}
                  aria-current={active ? "true" : undefined}
                >
                  <span className="filter-link__logo">
                    {store.logo_url ? (
                      <SafeImage src={store.logo_url} alt="" width={24} height={24} className="filter-link__img" />
                    ) : (
                      <StoreIcon size={14} />
                    )}
                  </span>
                  {store.name}
                  <span className="cat-chip__count">{n}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {shown.length === 0 ? (
          <div className="shop__empty">
            <p>{t("marketOffers.empty")}</p>
            <Link href="/shop?section=discounted" className="btn btn--outline">
              {t("nav.deals")}
            </Link>
          </div>
        ) : (
          <div className="offers-grid">
            {shown.map(({ offer, store }) => (
              <MarketOfferCard key={`${store.slug}-${offer.id}`} offer={offer} store={store} t={t} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function MarketOfferCard({ offer, store, t }: { offer: Offer; store: MarketStore; t: Translate }) {
  const href = offerHref(offer, store.slug);
  const deal = offerDealLabel(offer, t);
  const summary = previewText(
    offer.summary && offer.summary !== offer.name && offer.summary !== deal
      ? offer.summary
      : offer.description && offer.description !== offer.name
        ? offer.description
        : null,
    140,
  );
  const media = resolveMedia(offer);

  return (
    <article className="offer-card">
      <Link
        href={href}
        className="offer-card__media"
        aria-label={offer.name}
        style={media ? mediaRatioStyle(media.ratio) : undefined}
      >
        {media ? (
          <MediaView media={media} alt={offer.name} sizes="(max-width: 600px) 100vw, 420px" className="offer-card__img" />
        ) : (
          <span className="safe-img__fallback" aria-hidden />
        )}
        <span className="offer-type offer-card__type">{offerTypeLabel(offer.offer_type, t)}</span>
      </Link>

      <div className="offer-card__body">
        <Link href={storePath(store.slug)} className="product-card__store">
          <span className="product-card__store-logo">
            {store.logo_url ? (
              <SafeImage src={store.logo_url} alt="" width={22} height={22} className="product-card__store-img" />
            ) : (
              <StoreIcon size={14} />
            )}
          </span>
          <span className="product-card__store-name">{store.name}</span>
        </Link>
        <h2 className="offer-card__name">
          <Link href={href}>{offer.name}</Link>
        </h2>
        {summary && <p className="offer-card__summary">{summary}</p>}
        {deal && (
          <p className="offer-card__deal">
            <span className="offer-card__deal-value">{deal}</span>
          </p>
        )}
        <OfferCountdown startsAt={offer.starts_at} endsAt={offer.ends_at} />
        <div className="offer-card__actions">
          <Link href={href} className="btn btn--outline offer-card__details">
            {t("offers.details")}
          </Link>
        </div>
      </div>
      <span className="shine" aria-hidden />
    </article>
  );
}
