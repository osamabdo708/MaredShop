import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCategories,
  getOffer,
  getOffers,
  getProductsByIds,
  getStore,
  type Category,
  type Offer,
  type OfferItem,
  type Product,
} from "@/lib/api";
import {
  bundleOriginalTotal,
  offerDealLabel,
  offerHref,
  offerProductIds,
  offerTypeLabel,
} from "@/lib/offers";
import { getLocale, getT } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/messages";
import { formatPrice } from "@/lib/format";
import { buildShopHref } from "@/lib/shop-href";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SafeImage from "@/components/SafeImage";
import ProductCard from "@/components/ProductCard";
import StoreFeatures from "@/components/StoreFeatures";
import OfferOrderButtons from "@/components/offers/OfferOrderButtons";
import OfferCountdown from "@/components/offers/OfferCountdown";
import { SparklesIcon } from "@/components/icons";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { SITE_URL, siteUrl } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [store, offer, locale, t] = await Promise.all([
    getStore(),
    getOffer(id),
    getLocale(),
    getT(),
  ]);
  if (!offer) return { title: t("offers.notFoundTitle"), robots: { index: false } };

  const deal = offerDealLabel(offer, t);
  return pageMetadata({
    store,
    locale,
    title: offer.name,
    description:
      [offer.summary !== offer.name ? offer.summary : null, offer.description, deal]
        .filter(Boolean)
        .join(" — ") ||
      t("offers.exclusiveFrom", { type: offerTypeLabel(offer.offer_type, t), store: store.name }),
    path: offerHref(offer),
    images: [offer.image_url],
    imageAlt: offer.name,
    price: offer.bundle_price != null ? { amount: offer.bundle_price } : undefined,
  });
}

export default async function OfferPage({ params }: Props) {
  const { id } = await params;
  const [store, offer, t] = await Promise.all([getStore(), getOffer(id), getT()]);
  if (!offer) notFound();

  const [products, categories, allOffers] = await Promise.all([
    getProductsByIds(offerProductIds(offer)).catch((err) => {
      console.error(err);
      return [] as Product[];
    }),
    offer.category_ids.length
      ? getCategories()
          .then((c) => c.items)
          .catch(() => [] as Category[])
      : ([] as Category[]),
    getOffers()
      .then((o) => o.items)
      .catch(() => [] as Offer[]),
  ]);

  const productById = new Map(products.map((p) => [p.id, p]));
  const listed = offer.product_ids
    .map((pid) => productById.get(pid))
    .filter((p): p is Product => Boolean(p));
  const offerCategories = categories.filter((c) => offer.category_ids.includes(c.id));
  const others = allOffers.filter((o) => o.id !== offer.id);

  const deal = offerDealLabel(offer, t);
  const originalTotal = bundleOriginalTotal(offer, listed);
  const saving = originalTotal && offer.bundle_price != null ? originalTotal - offer.bundle_price : null;
  const showSummary = offer.summary && offer.summary !== offer.name;

  // Bundles have a single price, so they can be described as an Offer
  const offerJsonLd =
    offer.offer_type === "bundle" && offer.bundle_price != null
      ? {
          "@context": "https://schema.org",
          "@type": "Offer",
          name: offer.name,
          description: offer.description ?? offer.summary ?? undefined,
          url: siteUrl(offerHref(offer)),
          image: offer.image_url ?? undefined,
          price: offer.bundle_price,
          priceCurrency: "ILS",
          availability: "https://schema.org/InStock",
          validFrom: offer.starts_at ?? undefined,
          priceValidUntil: offer.ends_at?.slice(0, 10),
          seller: { "@type": "OnlineStore", name: store.name, url: SITE_URL },
          itemOffered: listed.map((p) => ({
            "@type": "Product",
            name: p.name,
            url: siteUrl(`/product/${p.slug}`),
            image: p.image_url ?? undefined,
          })),
        }
      : null;

  return (
    <>
      <Header store={store} variant="solid" />

      <main className="offer-detail">
        <JsonLd
          data={[
            breadcrumbJsonLd([
              [t("nav.home"), "/"],
              [t("offers.title"), "/offers"],
              [offer.name, offerHref(offer)],
            ]),
            ...(offerJsonLd ? [offerJsonLd] : []),
          ]}
        />
        {/* Banner */}
        <section className="offer-hero">
          {offer.image_url && (
            <div className="offer-hero__bg" aria-hidden>
              <SafeImage src={offer.image_url} alt="" fill sizes="100vw" className="offer-hero__bg-img" />
            </div>
          )}
          <span className="offer-hero__glow" aria-hidden />

          <div className="container offer-hero__inner">
            <div className="offer-hero__info">
              <nav className="breadcrumb offer-hero__crumbs" aria-label={t("nav.breadcrumb")}>
                <Link href="/">{t("nav.home")}</Link>
                <span aria-hidden>‹</span>
                <Link href="/offers">{t("offers.title")}</Link>
                <span aria-hidden>‹</span>
                <span className="breadcrumb__current">{offer.name}</span>
              </nav>

              <span className="offer-hero__tag">
                <SparklesIcon size={16} />
                {t("offers.exclusive", { type: offerTypeLabel(offer.offer_type, t) })}
              </span>

              <h1 className="offer-hero__title">{offer.name}</h1>
              {showSummary && <p className="offer-hero__summary">{offer.summary}</p>}
              {offer.description && <p className="offer-hero__desc">{offer.description}</p>}

              {deal && (
                <div className="offer-hero__deal">
                  <span className="offer-hero__deal-value">{deal}</span>
                  {originalTotal && (
                    <span className="offer-hero__deal-meta">
                      <span>
                        {t("offers.instead")} <del>{formatPrice(originalTotal)}</del>
                      </span>
                      {saving != null && saving > 0 && (
                        <strong className="offer-hero__save">
                          {t("product.save", { amount: formatPrice(saving) })}
                        </strong>
                      )}
                    </span>
                  )}
                </div>
              )}

              <OfferCountdown startsAt={offer.starts_at} endsAt={offer.ends_at} variant="light" />

              <div className="offer-hero__actions">
                <OfferOrderButtons offer={offer} store={store} />
              </div>
            </div>

            {offer.image_url && (
              <div className="offer-hero__poster">
                <span className="offer-hero__ribbon">{t("offers.special")}</span>
                <div className="offer-hero__frame">
                  <SafeImage
                    src={offer.image_url}
                    alt={offer.name}
                    fill
                    skeleton
                    priority
                    sizes="(max-width: 900px) 90vw, 480px"
                    className="offer-hero__img"
                  />
                  <span className="shine" aria-hidden />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* What the offer includes */}
        <div className="container">
          {offer.offer_type === "bundle" && listed.length > 0 && (
            <section className="offer-block">
              <OfferBlockHead title={t("offers.bundleContents")} subtitle={t("offers.bundleSubtitle")} />
              <div className="offer-equation">
                {listed.map((product, i) => (
                  <div key={product.id} className="offer-equation__part">
                    {i > 0 && (
                      <span className="offer-equation__op" aria-hidden>
                        +
                      </span>
                    )}
                    <EquationItem product={product} />
                  </div>
                ))}
                {offer.bundle_price != null && (
                  <div className="offer-equation__part">
                    <span className="offer-equation__op offer-equation__op--eq" aria-hidden>
                      =
                    </span>
                    <div className="offer-equation__result">
                      <span className="offer-equation__result-label">{t("offers.bundlePrice")}</span>
                      <span className="offer-equation__result-price">{formatPrice(offer.bundle_price)}</span>
                      {originalTotal && <del>{formatPrice(originalTotal)}</del>}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {offer.offer_type === "buy_x_get_y" && (
            <section className="offer-block">
              <OfferBlockHead title={t("offers.details")} subtitle={deal ?? undefined} />
              <div className="offer-bxgy">
                <ItemGroup
                  label={offer.buy_qty ? t("offers.buyN", { n: offer.buy_qty }) : t("offers.buy")}
                  items={offer.buy_items}
                  fallback={listed}
                  productById={productById}
                  t={t}
                />
                <span className="offer-equation__op offer-bxgy__arrow" aria-hidden>
                  ←
                </span>
                <ItemGroup
                  label={offer.get_qty ? t("offers.getN", { n: offer.get_qty }) : t("offers.get")}
                  items={offer.get_items}
                  fallback={offer.get_items.length ? [] : listed}
                  productById={productById}
                  highlight
                  t={t}
                />
              </div>
            </section>
          )}

          {offer.offer_type === "product_discount" && listed.length > 0 && (
            <section className="offer-block">
              <OfferBlockHead title={t("offers.included")} subtitle={deal ?? undefined} />
              <div className="product-grid">
                {listed.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    store={store}
                    brandHref={product.brand ? buildShopHref({}, { brand_id: product.brand.id }) : null}
                  />
                ))}
              </div>
            </section>
          )}

          {offerCategories.length > 0 && (
            <section className="offer-block">
              <OfferBlockHead title={t("offers.categories")} />
              <div className="offer-cats">
                {offerCategories.map((c) => (
                  <Link key={c.id} href={buildShopHref({}, { category_id: c.id })} className="offer-cats__chip">
                    {c.name}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* How to order */}
          <section className="offer-block">
            <OfferBlockHead title={t("offers.howTo")} />
            <ol className="offer-steps">
              <li>
                <span className="offer-steps__num">1</span>
                <strong>{t("offers.step1")}</strong>
                <span>{t("offers.step1Text")}</span>
              </li>
              <li>
                <span className="offer-steps__num">2</span>
                <strong>{t("offers.step2")}</strong>
                <span>{t("offers.step2Text")}</span>
              </li>
              <li>
                <span className="offer-steps__num">3</span>
                <strong>{t("offers.step3")}</strong>
                <span>{t("offers.step3Text")}</span>
              </li>
            </ol>
          </section>

          <div className="features-wrap">
            <StoreFeatures store={store} />
          </div>

          {others.length > 0 && (
            <section className="offer-block">
              <OfferBlockHead title={t("offers.others")} href="/offers" linkLabel={t("offers.allOffers")} />
              <div className="offer-others">
                {others.slice(0, 4).map((o) => (
                  <Link key={o.id} href={offerHref(o)} className="offer-mini">
                    <span className="offer-mini__media">
                      {o.image_url ? (
                        <SafeImage src={o.image_url} alt="" fill sizes="(max-width: 600px) 50vw, 300px" className="offer-mini__img" />
                      ) : (
                        <span className="safe-img__fallback" aria-hidden />
                      )}
                      <span className="offer-type offer-mini__type">{offerTypeLabel(o.offer_type, t)}</span>
                    </span>
                    <span className="offer-mini__name">{o.name}</span>
                    {offerDealLabel(o, t) && <span className="offer-mini__deal">{offerDealLabel(o, t)}</span>}
                    <span className="shine" aria-hidden />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer store={store} />
    </>
  );
}

function OfferBlockHead({
  title,
  subtitle,
  href,
  linkLabel,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="offer-block__head">
      <div>
        <h2 className="offer-block__title">{title}</h2>
        {subtitle && <p className="offer-block__subtitle">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="section-head__link">
          {linkLabel} <span aria-hidden className="dir-arrow">←</span>
        </Link>
      )}
    </div>
  );
}

function EquationItem({ product, qty }: { product: Product; qty?: number }) {
  return (
    <Link href={`/product/${product.slug}`} className="offer-item">
      <span className="offer-item__media">
        {product.image_url ? (
          <SafeImage src={product.image_url} alt="" fill sizes="160px" className="offer-item__img" />
        ) : (
          <span className="safe-img__fallback" aria-hidden />
        )}
        {qty != null && qty > 1 && <span className="offer-item__qty">×{qty}</span>}
      </span>
      <span className="offer-item__name" dir="auto" title={product.name}>
        {product.name}
      </span>
      <span className="offer-item__price">{formatPrice(product.price)}</span>
    </Link>
  );
}

// "Buy" or "get" side of a buy-x-get-y offer
function ItemGroup({
  label,
  items,
  fallback,
  productById,
  highlight = false,
  t,
}: {
  label: string;
  items: OfferItem[];
  fallback: Product[];
  productById: Map<string, Product>;
  highlight?: boolean;
  t: Translate;
}) {
  const entries = items.length
    ? items.map((item) => ({ product: productById.get(item.product_id), qty: item.qty, name: item.name }))
    : fallback.map((product) => ({ product, qty: 1, name: product.name }));

  return (
    <div className={`offer-bxgy__group${highlight ? " offer-bxgy__group--get" : ""}`}>
      <span className="offer-bxgy__label">{label}</span>
      <div className="offer-bxgy__items">
        {entries.length === 0 ? (
          <span className="offer-bxgy__any">{t("offers.anyIncluded")}</span>
        ) : (
          entries.map(({ product, qty, name }, i) =>
            product ? (
              <EquationItem key={`${product.id}-${i}`} product={product} qty={qty} />
            ) : (
              <span key={`${name}-${i}`} className="offer-item offer-item--plain">
                <span className="offer-item__name">{name}</span>
                {qty > 1 && <span className="offer-item__price">×{qty}</span>}
              </span>
            ),
          )
        )}
      </div>
    </div>
  );
}
