import PageHero from "@/components/PageHero";
import Breadcrumb from "@/components/Breadcrumb";
import StoreInfoCard from "@/components/store/StoreInfoCard";
import type { Metadata } from "next";
import Link from "next/link";
import {
  getOffers,
  getProductsByIds,
  type Offer,
  type Product,
} from "@/lib/api";
import {
  bundleOriginalTotal,
  isOfferRunning,
  offerDealLabel,
  offerHref,
  offerListedIds,
  offerProductIds,
  offerTypeLabel,
} from "@/lib/offers";
import { getLocale, getT } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/messages";
import { formatPrice, previewText } from "@/lib/format";
import { mediaRatioStyle, previewImageUrl, resolveMedia } from "@/lib/media";
import { loadStore } from "@/lib/store-page";
import { productPath, storePath } from "@/lib/paths";
import { buildShopHref } from "@/lib/shop-href";
import MediaView from "@/components/MediaView";
import SafeImage from "@/components/SafeImage";
import OfferCountdown from "@/components/offers/OfferCountdown";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

type Params = Promise<{ store: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { store: slug } = await params;
  const store = await loadStore(slug);
  const [offers, locale, t] = await Promise.all([
    getOffers(store.slug)
      .then((o) => o.items)
      .catch(() => []),
    getLocale(),
    getT(),
  ]);
  const running = offers.filter((o) => isOfferRunning(o));
  return pageMetadata({
    store,
    locale,
    title: `${t("offers.title")} — ${store.name}`,
    description:
      running.length > 0
        ? t("offers.metaCount", {
            n: running.length,
            store: store.name,
            names: running.map((o) => o.name).join(t("common.listSeparator")),
          })
        : t("offers.metaDefault", { store: store.name }),
    path: storePath(store.slug, "/offers"),
    // Share preview shows the current offer posters
    images: running.map((o) => previewImageUrl(o)),
    imageAlt: t("offers.title"),
  });
}

export default async function OffersPage({ params }: { params: Params }) {
  const { store: slug } = await params;
  const store = await loadStore(slug);
  const s = store.slug;
  const [offers, t] = await Promise.all([getOffers(s), getT()]);

  // One catalogue lookup for the products of every offer
  const allIds = [...new Set(offers.items.flatMap(offerProductIds))];
  const products = await getProductsByIds(s, allIds).catch((err) => {
    console.error(err);
    return [] as Product[];
  });
  const productById = new Map(products.map((p) => [p.id, p]));

  return (
    <>
      <main className="offers-page">
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "ItemList",
              name: t("offers.title"),
              itemListElement: offers.items.map((offer, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: offer.name,
                url: siteUrl(offerHref(offer, s)),
              })),
            },
          ]}
        />
        <PageHero
          crumbsOnly
          crumbs={[
            { label: t("nav.stores"), href: "/stores" },
            { label: store.name, href: storePath(s) },
            { label: t("offers.title") },
          ]}
          title={t("store.offersTitle", { store: store.name })}
          lead={t("store.offersLead", { store: store.name })}
        />
        <div className="container">
          <StoreInfoCard store={store} />
          {offers.items.length === 0 ? (
            <div className="shop__empty">
              <p>{t("offers.empty")}</p>
              <Link href={buildShopHref({}, {}, storePath(s))} className="btn btn--outline">
                {t("common.browseShop")}
              </Link>
            </div>
          ) : (
            <div className="offers-grid">
              {offers.items.map((offer) => (
                <OfferCard
                  key={offer.id}
                  offer={offer}
                  storeSlug={s}
                  t={t}
                  products={offerListedIds(offer)
                    .map((id) => productById.get(id))
                    .filter((p): p is Product => Boolean(p))}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}

function OfferCard({
  offer,
  storeSlug,
  products,
  t,
}: {
  offer: Offer;
  storeSlug: string;
  products: Product[];
  t: Translate;
}) {
  const deal = offerDealLabel(offer, t);
  const originalTotal = bundleOriginalTotal(offer, products);
  const summary = previewText(
    offer.summary && offer.summary !== offer.name && offer.summary !== deal ? offer.summary : null,
    140,
  );
  const description = previewText(
    offer.description && offer.description !== offer.summary && offer.description !== offer.name
      ? offer.description
      : null,
    140,
  );

  const media = resolveMedia(offer);

  return (
    <article id={`offer-${offer.id}`} className="offer-card">
      <Link
        href={offerHref(offer, storeSlug)}
        className="offer-card__media"
        aria-label={offer.name}
        style={media ? mediaRatioStyle(media.ratio) : undefined}
      >
        {media ? (
          <MediaView
            media={media}
            alt={offer.name}
            sizes="(max-width: 600px) 100vw, 420px"
            className="offer-card__img"
          />
        ) : (
          <span className="safe-img__fallback" aria-hidden />
        )}
        <span className="offer-type offer-card__type">{offerTypeLabel(offer.offer_type, t)}</span>
      </Link>

      <div className="offer-card__body">
        <h2 className="offer-card__name">
          <Link href={offerHref(offer, storeSlug)}>{offer.name}</Link>
        </h2>
        {summary && <p className="offer-card__summary">{summary}</p>}
        {description && description !== summary && <p className="offer-card__desc">{description}</p>}

        {deal && (
          <p className="offer-card__deal">
            <span className="offer-card__deal-value">{deal}</span>
            {originalTotal && (
              <span className="offer-card__deal-was">
                {t("offers.instead")} <del>{formatPrice(originalTotal)}</del>
              </span>
            )}
          </p>
        )}

        <OfferCountdown startsAt={offer.starts_at} endsAt={offer.ends_at} />

        {products.length > 0 && (
          <div
            className={`offer-card__products-wrap${products.length > 5 ? " offer-card__products-wrap--fade" : ""}`}
          >
            <ul className="offer-card__products">
              {products.slice(0, 5).map((product) => (
                <li key={product.id}>
                  <Link href={productPath(storeSlug, product.slug)} className="offer-product">
                    <span className="offer-product__thumb">
                      {product.image_url && (
                        <SafeImage
                          src={product.image_url}
                          alt=""
                          fill
                          sizes="48px"
                          className="offer-product__img"
                        />
                      )}
                    </span>
                    <span className="offer-product__name" dir="auto" title={product.name}>
                      {product.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="offer-card__actions">
          <Link href={offerHref(offer, storeSlug)} className="btn btn--outline offer-card__details">
            {t("offers.details")}
          </Link>
        </div>
      </div>
      <span className="shine" aria-hidden />
    </article>
  );
}
