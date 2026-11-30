import CrumbsStrip from "@/components/CrumbsStrip";
import Breadcrumb from "@/components/Breadcrumb";
import StoreInfoCard from "@/components/store/StoreInfoCard";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCategories,
  getOffer,
  getOffers,
  getProductsByIds,
  type Category,
  type Offer,
  type OfferItem,
  type Product,
} from "@/lib/api";
import {
  asBundleRecipe,
  isOfferRunning,
  asDiscountRecipe,
  asWholesaleRecipe,
  bundleOriginalTotal,
  offerDealLabel,
  offerHref,
  offerListedIds,
  offerProductIds,
  offerTypeLabel,
  resolveBundleView,
  resolveBxgyView,
} from "@/lib/offers";
import { getLocale, getT } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/messages";
import { formatPrice } from "@/lib/format";
import { mediaRatioStyle, previewImageUrl, resolveMedia } from "@/lib/media";
import { buildShopHref } from "@/lib/shop-href";
import { loadStore } from "@/lib/store-page";
import { productPath, storePath } from "@/lib/paths";
import MediaView from "@/components/MediaView";
import SafeImage from "@/components/SafeImage";
import OfferAddToCart from "@/components/offers/OfferAddToCart";
import OfferCountdown from "@/components/offers/OfferCountdown";
import { SparklesIcon } from "@/components/icons";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

type Props = { params: Promise<{ store: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { store: slug, id } = await params;
  const store = await loadStore(slug);
  const [offer, locale, t] = await Promise.all([
    getOffer(store.slug, id),
    getLocale(),
    getT(),
  ]);
  if (!offer) return { title: t("offers.notFoundTitle"), robots: { index: false } };

  const deal = offerDealLabel(offer, t);
  return pageMetadata({
    store,
    locale,
    title: `${offer.name} — ${store.name}`,
    description:
      [offer.summary !== offer.name ? offer.summary : null, offer.description, deal]
        .filter(Boolean)
        .join(" — ") ||
      t("offers.exclusiveFrom", { type: offerTypeLabel(offer.offer_type, t), store: store.name }),
    path: offerHref(offer, store.slug),
    // Ended or not started yet: reachable, but not worth indexing
    noindex: !isOfferRunning(offer),
    images: [previewImageUrl(offer)],
    imageAlt: offer.name,
    price:
      asBundleRecipe(offer)?.bundle_price != null
        ? { amount: asBundleRecipe(offer)!.bundle_price! }
        : asWholesaleRecipe(offer)?.items[0]?.breaks[0]
          ? { amount: asWholesaleRecipe(offer)!.items[0].breaks[0].unit_price }
          : undefined,
  });
}

export default async function OfferPage({ params }: Props) {
  const { store: slug, id } = await params;
  const store = await loadStore(slug);
  const s = store.slug;
  const base = storePath(s);
  const [offer, t] = await Promise.all([getOffer(s, id), getT()]);
  if (!offer) notFound();

  const [products, categories, allOffers] = await Promise.all([
    getProductsByIds(s, offerProductIds(offer)).catch((err) => {
      console.error(err);
      return [] as Product[];
    }),
    offer.category_ids.length
      ? getCategories(s)
          .then((c) => c.items)
          .catch(() => [] as Category[])
      : ([] as Category[]),
    getOffers(s)
      .then((o) => o.items)
      .catch(() => [] as Offer[]),
  ]);

  const productById = new Map(products.map((p) => [p.id, p]));
  const listed = offerListedIds(offer)
    .map((pid) => productById.get(pid))
    .filter((p): p is Product => Boolean(p));
  const offerCategories = categories.filter((c) => offer.category_ids.includes(c.id));
  const others = allOffers.filter((o) => o.id !== offer.id);

  const deal = offerDealLabel(offer, t);
  const bundle = resolveBundleView(offer);
  const bxgy = resolveBxgyView(offer);
  const discount = asDiscountRecipe(offer);
  const wholesale = asWholesaleRecipe(offer);
  const originalTotal = bundleOriginalTotal(offer, listed);
  const bundlePrice = bundle?.bundlePrice ?? null;
  const saving = originalTotal && bundlePrice != null ? originalTotal - bundlePrice : null;
  const showSummary =
    Boolean(offer.summary) &&
    offer.summary !== offer.name &&
    offer.summary !== deal &&
    bxgy?.mode !== "cross";
  const media = resolveMedia(offer);
  const posterImage = media?.type === "image" ? media : null;

  // Bundles have a single price, so they can be described as an Offer
  const offerJsonLd =
    bundlePrice != null
      ? {
          "@context": "https://schema.org",
          "@type": "Offer",
          name: offer.name,
          description: offer.description ?? offer.summary ?? undefined,
          url: siteUrl(offerHref(offer, s)),
          image: previewImageUrl(offer) ?? undefined,
          price: bundlePrice,
          priceCurrency: "ILS",
          availability: "https://schema.org/InStock",
          validFrom: offer.starts_at ?? undefined,
          priceValidUntil: offer.ends_at?.slice(0, 10),
          seller: { "@type": "OnlineStore", name: store.name, url: siteUrl(base) },
          itemOffered: listed.map((p) => ({
            "@type": "Product",
            name: p.name,
            url: siteUrl(productPath(s, p.slug)),
            image: p.image_url ?? undefined,
          })),
        }
      : null;

  return (
    <>
      <main className="offer-detail">
        <JsonLd
          data={[
            ...(offerJsonLd ? [offerJsonLd] : []),
          ]}
        />

        <CrumbsStrip
          items={[
            { label: t("nav.stores"), href: "/stores" },
            { label: store.name, href: base },
            { label: t("offers.title"), href: `${base}/offers` },
            { label: offer.name },
          ]}
        />

        {/* Banner */}
        <section className="offer-hero">
          {posterImage && (
            <div className="offer-hero__bg" aria-hidden>
              <SafeImage src={posterImage.url} alt="" fill sizes="100vw" className="offer-hero__bg-img" />
            </div>
          )}
          <span className="offer-hero__glow" aria-hidden />

          <div className="container offer-hero__inner">
            <div className="offer-hero__info">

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
            </div>

            {media && (
              <div className="offer-hero__poster">
                <span className="offer-hero__ribbon">{t("offers.special")}</span>
                <div
                  className="offer-hero__frame"
                  style={mediaRatioStyle(media.ratio)}
                >
                  <MediaView
                    media={media}
                    alt={offer.name}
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
        <div className="container offer-seller">
          <StoreInfoCard store={store} />
        </div>

        <div className="container">
          {bundle && bundle.items.length > 0 && (
            <section className="offer-block">
              <OfferBlockHead
                title={t("offers.bundleContents")}
                subtitle={
                  bundle.mode === "pool"
                    ? bundle.bundleQty
                      ? t("offers.bundleAnySubtitle", { n: bundle.bundleQty })
                      : t("offers.bundlePickSubtitle")
                    : t("offers.bundleSubtitle")
                }
              />
              <div className={`offer-equation${bundle.mode === "pool" ? " offer-equation--pool" : ""}`}>
                {bundle.items.map((line, i) => {
                  const product = productById.get(line.product_id);
                  return (
                    <div key={`${line.product_id}-${i}`} className="offer-equation__part">
                      {bundle.mode === "set" && i > 0 && (
                        <span className="offer-equation__op" aria-hidden>
                          +
                        </span>
                      )}
                      {product ? (
                        <EquationItem storeSlug={s} product={product} qty={line.qty} t={t} />
                      ) : (
                        <span className="offer-item offer-item--plain">
                          <span className="offer-item__name">{line.name || line.product_id}</span>
                          {line.qty > 1 && <span className="offer-item__price">×{line.qty}</span>}
                        </span>
                      )}
                    </div>
                  );
                })}
                {bundlePrice != null && (
                  <div className="offer-equation__part">
                    <span className="offer-equation__op offer-equation__op--eq" aria-hidden>
                      =
                    </span>
                    <div className="offer-equation__result">
                      <span className="offer-equation__result-label">{t("offers.bundlePrice")}</span>
                      <span className="offer-equation__result-price">{formatPrice(bundlePrice)}</span>
                      {originalTotal && <del>{formatPrice(originalTotal)}</del>}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {bxgy && (
            <section className="offer-block">
              <OfferBlockHead
                title={t("offers.details")}
                subtitle={
                  bxgy.mode === "pool"
                    ? offer.summary || t("offers.bxgyPool")
                    : bxgy.mode === "same"
                      ? t("offers.bxgySame")
                      : t("offers.bxgyCross")
                }
              />
              <div className="offer-bxgy">
                <ItemGroup
                  s={s}
                  label={
                    bxgy.buyQty
                      ? bxgy.mode === "pool"
                        ? t("offers.buyAnyN", { n: bxgy.buyQty })
                        : t("offers.buyN", { n: bxgy.buyQty })
                      : t("offers.buy")
                  }
                  items={bxgy.buyItems}
                  productById={productById}
                  t={t}
                />
                <span className="offer-equation__op offer-bxgy__arrow" aria-hidden>
                  ←
                </span>
                <ItemGroup
                  s={s}
                  label={bxgy.getQty ? t("offers.getN", { n: bxgy.getQty }) : t("offers.get")}
                  items={bxgy.getItems}
                  emptyLabel={t("offers.anyIncluded")}
                  productById={productById}
                  highlight
                  free={bxgy.mode !== "pool"}
                  t={t}
                />
              </div>
            </section>
          )}

          {discount && listed.length > 0 && (
            <section className="offer-block">
              <OfferBlockHead title={t("offers.included")} subtitle={deal ?? undefined} />
              <div className="offer-equation offer-equation--pool">
                {listed.map((product) => (
                  <div key={product.id} className="offer-equation__part">
                    <EquationItem storeSlug={s} product={product} t={t} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {wholesale && (
            <section className="offer-block">
              <OfferBlockHead title={t("offers.wholesaleTitle")} subtitle={t("offers.wholesaleSubtitle")} />
              <div className="offer-wholesale">
                {wholesale.items.map((item) => {
                  const product = productById.get(item.product_id);
                  return (
                    <article key={item.product_id} className="offer-wholesale__card">
                      {product ? (
                        <EquationItem storeSlug={s} product={product} t={t} />
                      ) : (
                        <span className="offer-item offer-item--plain">
                          <span className="offer-item__name">{item.name || item.product_id}</span>
                        </span>
                      )}
                      <table className="offer-wholesale__table">
                        <thead>
                          <tr>
                            <th>{t("offers.wholesaleQty")}</th>
                            <th>{t("offers.wholesaleUnit")}</th>
                            <th>{t("offers.wholesaleTotal")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {item.breaks.map((row) => (
                            <tr key={row.qty}>
                              <td>{row.qty}</td>
                              <td>{formatPrice(row.unit_price)}</td>
                              <td>{formatPrice(row.total_price)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {offerCategories.length > 0 && (
            <section className="offer-block">
              <OfferBlockHead title={t("offers.categories")} />
              <div className="offer-cats">
                {offerCategories.map((c) => (
                  <Link key={c.id} href={buildShopHref({}, { category_id: c.id }, base)} className="offer-cats__chip">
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

          {others.length > 0 && (
            <section className="offer-block">
              <OfferBlockHead title={t("offers.others")} href={`${base}/offers`} linkLabel={t("offers.allOffers")} />
              <div className="offer-others">
                {others.slice(0, 4).map((o) => {
                  const otherMedia = resolveMedia(o);
                  return (
                    <Link key={o.id} href={offerHref(o, s)} className="offer-mini">
                      <span className="offer-mini__media">
                        {otherMedia ? (
                          <MediaView
                            media={otherMedia}
                            alt=""
                            sizes="(max-width: 600px) 50vw, 300px"
                            className="offer-mini__img"
                          />
                        ) : (
                          <span className="safe-img__fallback" aria-hidden />
                        )}
                        <span className="offer-type offer-mini__type">{offerTypeLabel(o.offer_type, t)}</span>
                      </span>
                      <span className="offer-mini__name">{o.name}</span>
                      {offerDealLabel(o, t) && <span className="offer-mini__deal">{offerDealLabel(o, t)}</span>}
                      <span className="shine" aria-hidden />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>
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

function EquationItem({
  product,
  storeSlug,
  qty,
  free,
  t,
}: {
  product: Product;
  storeSlug: string;
  qty?: number;
  free?: boolean;
  t: Translate;
}) {
  return (
    <div className={`offer-item${free ? " offer-item--free" : ""}`}>
      <Link href={productPath(storeSlug, product.slug)} className="offer-item__link">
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
        <span className={`offer-item__price${free ? " offer-item__price--free" : ""}`}>
          {free ? t("offers.free") : formatPrice(product.price)}
        </span>
      </Link>
      <OfferAddToCart product={product} />
    </div>
  );
}

// "Buy" or "get" side of a buy-x-get-y offer
function ItemGroup({
  label,
  items,
  emptyLabel,
  productById,
  highlight = false,
  free = false,
  s,
  t,
}: {
  /** Store slug */
  s: string;
  label: string;
  items: OfferItem[];
  emptyLabel?: string;
  productById: Map<string, Product>;
  highlight?: boolean;
  free?: boolean;
  t: Translate;
}) {
  return (
    <div className={`offer-bxgy__group${highlight ? " offer-bxgy__group--get" : ""}`}>
      <span className="offer-bxgy__label">{label}</span>
      <div className="offer-bxgy__items">
        {items.length === 0 ? (
          <span className="offer-bxgy__any">{emptyLabel ?? t("offers.anyIncluded")}</span>
        ) : (
          items.map((item, i) => {
            const product = productById.get(item.product_id);
            return product ? (
              <EquationItem storeSlug={s} key={`${product.id}-${i}`} product={product} qty={item.qty} free={free} t={t} />
            ) : (
              <span key={`${item.product_id}-${i}`} className="offer-item offer-item--plain">
                <span className="offer-item__name">{item.name || item.product_id}</span>
                {item.qty > 1 && <span className="offer-item__price">×{item.qty}</span>}
                {free && <span className="offer-item__price offer-item__price--free">{t("offers.free")}</span>}
              </span>
            );
          })
        )}
      </div>
    </div>
  );
}
