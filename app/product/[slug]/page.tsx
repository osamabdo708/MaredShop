import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOffers, getProduct, getRelatedProducts, getStore, type Offer } from "@/lib/api";
import { resolveMedia } from "@/lib/media";
import {
  isOfferRunning,
  offerDealLabel,
  offerHref,
  offerIncludes,
  offerTypeLabel,
} from "@/lib/offers";
import { getLocale, getT } from "@/lib/i18n/server";
import { buildShopHref } from "@/lib/shop-href";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MediaView from "@/components/MediaView";
import SafeImage from "@/components/SafeImage";
import Stars from "@/components/Stars";
import ProductView from "@/components/product/ProductView";
import ProductShare from "@/components/product/ProductShare";
import ProductDescription from "@/components/product/ProductDescription";
import ProductReviews from "@/components/product/ProductReviews";
import ProductSection from "@/components/home/ProductSection";
import StoreFeatures from "@/components/StoreFeatures";
import { SITE_URL, siteUrl } from "@/lib/site";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const [store, product, locale, t] = await Promise.all([
    getStore(),
    getProduct(slug),
    getLocale(),
    getT(),
  ]);
  if (!product) return { title: t("product.notFoundTitle"), robots: { index: false } };

  const fallback = [product.name, product.brand?.name, t("product.availableAt", { store: store.name })]
    .filter(Boolean)
    .join(" — ");
  return pageMetadata({
    store,
    locale,
    title: product.seo.title ?? product.name,
    description: product.seo.description ?? product.description ?? fallback,
    path: `/product/${product.slug}`,
    images: [product.image_url, ...product.gallery_images],
    imageAlt: product.name,
    price: {
      amount:
        product.sale_price != null && product.sale_price < product.price
          ? product.sale_price
          : (product.price_range?.min ?? product.price),
      inStock: product.in_stock,
    },
  });
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [store, product, t] = await Promise.all([getStore(), getProduct(slug), getT()]);
  if (!product) notFound();

  const [related, offers] = await Promise.all([
    getRelatedProducts(product).catch((err) => {
      console.error(err);
      return [];
    }),
    getOffers()
      .then((o) => o.items)
      .catch(() => [] as Offer[]),
  ]);
  // Running offers this product is part of
  const productOffers = offers.filter((o) => isOfferRunning(o) && offerIncludes(o, product));

  const brandHref = product.brand ? buildShopHref({}, { brand_id: product.brand.id }) : null;
  const categoryHref = product.category
    ? buildShopHref({}, { category_id: product.category.id })
    : null;

  // Structured data so search engines can show price, stock and rating
  const productUrl = siteUrl(`/product/${product.slug}`);
  const availability = product.in_stock
    ? "https://schema.org/InStock"
    : "https://schema.org/OutOfStock";
  const range = product.price_range;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url: productUrl,
    image: [...new Set([product.image_url, ...product.gallery_images].filter(Boolean))],
    description: product.description ?? undefined,
    sku: product.sku ?? undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    category: product.category?.name,
    offers:
      range && range.min !== range.max
        ? {
            "@type": "AggregateOffer",
            lowPrice: range.min,
            highPrice: range.max,
            priceCurrency: "ILS",
            offerCount: product.variants.length || undefined,
            availability,
            url: productUrl,
          }
        : {
            "@type": "Offer",
            price:
              product.sale_price != null && product.sale_price < product.price
                ? product.sale_price
                : product.price,
            priceCurrency: "ILS",
            availability,
            itemCondition: "https://schema.org/NewCondition",
            url: productUrl,
            seller: { "@type": "OnlineStore", name: store.name, url: SITE_URL },
          },
    aggregateRating:
      product.rating.count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: product.rating.average,
            reviewCount: product.rating.count,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
    review: product.reviews.length
      ? product.reviews.slice(0, 5).map((r) => ({
          "@type": "Review",
          author: { "@type": "Person", name: r.display_name || t("common.customer") },
          datePublished: r.created_at.slice(0, 10),
          reviewBody: r.comment ?? undefined,
          reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
        }))
      : undefined,
  };

  const breadcrumb = breadcrumbJsonLd([
    [t("nav.home"), "/"],
    [t("nav.shop"), "/shop"],
    ...(product.category && categoryHref
      ? [[product.category.name, categoryHref] as [string, string]]
      : []),
    [product.name, `/product/${product.slug}`],
  ]);

  return (
    <>
      <Header store={store} variant="solid" />

      <main className="product-page">
        <JsonLd data={[jsonLd, breadcrumb]} />

        <div className="container">
          <nav className="breadcrumb" aria-label={t("nav.breadcrumb")}>
            <Link href="/">{t("nav.home")}</Link>
            <span aria-hidden>‹</span>
            <Link href="/shop">{t("nav.shop")}</Link>
            {product.category && categoryHref && (
              <>
                <span aria-hidden>‹</span>
                <Link href={categoryHref}>{product.category.name}</Link>
              </>
            )}
            <span aria-hidden>‹</span>
            <span className="breadcrumb__current" dir="auto">
              {product.name}
            </span>
          </nav>

          <ProductView
            product={product}
            channels={{
              whatsapp: store.channels?.buy_now?.whatsapp ?? null,
              telegram: store.channels?.buy_now?.telegram ?? null,
            }}
            header={
              <div key="header" className="pdp__header">
                <h1 className="pdp__name" dir="auto">
                  {product.name}
                </h1>
                {product.brand && brandHref && (
                  <Link href={brandHref} className="pdp__brand">
                    {product.brand.logo_url && (
                      <span className="pdp__brand-logo">
                        <SafeImage
                          src={product.brand.logo_url}
                          alt=""
                          width={36}
                          height={36}
                          className="pdp__brand-img"
                        />
                      </span>
                    )}
                    {product.brand.name}
                  </Link>
                )}
                <a href="#reviews" className="rating pdp__rating">
                  <Stars value={product.rating.average} size={18} />
                  {product.rating.count > 0 && (
                    <span className="rating__value">{product.rating.average.toFixed(1)}</span>
                  )}
                  <span className="rating__count">
                    ({t("product.reviewsCount", { n: product.rating.count })})
                  </span>
                </a>
                <ProductShare name={product.name} storeName={store.name} slug={product.slug} />
              </div>
            }
            details={
              (product.description || product.category || productOffers.length > 0) && (
                <div key="details" className="pdp__details">
                  {productOffers.length > 0 && (
                    <div className="pdp__offers">
                      <h2 className="pdp-section-title">{t("product.inOffer")}</h2>
                      {productOffers.map((offer) => {
                        const offerMedia = resolveMedia(offer);
                        return (
                        <Link key={offer.id} href={offerHref(offer)} className="pdp-offer">
                          <span className="pdp-offer__media">
                            {offerMedia ? (
                              <MediaView
                                media={offerMedia}
                                alt={offer.name}
                                sizes="(max-width: 900px) 100vw, 560px"
                                className="pdp-offer__img"
                              />
                            ) : (
                              <span className="safe-img__fallback" aria-hidden />
                            )}
                            <span className="offer-type pdp-offer__type">
                              {offerTypeLabel(offer.offer_type, t)}
                            </span>
                          </span>
                          <span className="pdp-offer__body">
                            <span className="pdp-offer__name">{offer.name}</span>
                            {offerDealLabel(offer, t) && (
                              <span className="pdp-offer__deal">{offerDealLabel(offer, t)}</span>
                            )}
                            <span className="pdp-offer__more">
                              {t("offers.details")}{" "}
                              <span aria-hidden className="dir-arrow">
                                ←
                              </span>
                            </span>
                          </span>
                          <span className="shine" aria-hidden />
                        </Link>
                        );
                      })}
                    </div>
                  )}
                  {product.description && (
                    <>
                      <h2 className="pdp-section-title">{t("product.description")}</h2>
                      <ProductDescription text={product.description} />
                    </>
                  )}
                  {product.category && categoryHref && (
                    <p className="pdp__category">
                      {t("product.category")} <Link href={categoryHref}>{product.category.name}</Link>
                    </p>
                  )}
                </div>
              )
            }
          />

          <div className="features-wrap">
            <StoreFeatures store={store} />
          </div>

          <ProductReviews product={product} />
        </div>

        <ProductSection
          title={t("product.related")}
          subtitle={
            [product.brand?.name, product.category?.name].filter(Boolean).join(" · ") ||
            undefined
          }
          href={brandHref ?? categoryHref ?? "/shop"}
          products={related}
          store={store}
          tinted
        />
      </main>

      <Footer store={store} />
    </>
  );
}
