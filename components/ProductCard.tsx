"use client";

import Link from "next/link";
import type { Product, Store } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import ProductCardActions from "./ProductCardActions";
import OfferBadge from "./offers/OfferBadge";
import SafeImage from "./SafeImage";
import Stars from "./Stars";
import { useI18n } from "@/components/I18nProvider";

function PriceBlock({ product }: { product: Product }) {
  const range = product.price_range;
  if (range && range.min !== range.max) {
    return (
      <div className="price">
        <span className="price__current">
          {formatPrice(range.min)} – {formatPrice(range.max)}
        </span>
      </div>
    );
  }

  const sale = product.sale_price;
  const onSale = sale != null && sale < product.price;

  return (
    <div className="price">
      <span className="price__current">{formatPrice(onSale ? sale : product.price)}</span>
      {onSale && <del className="price__old">{formatPrice(product.price)}</del>}
    </div>
  );
}

function discountLabel(product: Product) {
  const d = product.discount;
  if (!d) return null;
  if (d.percentage > 0) return `-${d.percentage}%`;
  if (d.amount > 0) return `-${formatPrice(d.amount)}`;
  return d.name;
}

export default function ProductCard({
  product,
  store,
  brandHref,
}: {
  product: Product;
  store: Store;
  brandHref: string | null;
}) {
  const { t } = useI18n();
  const badge = discountLabel(product);
  const whatsapp = store.channels?.buy_now?.whatsapp;
  const telegram = store.channels?.buy_now?.telegram;
  const channels = { whatsapp: whatsapp ?? null, telegram: telegram ?? null };
  const href = `/product/${product.slug}`;

  return (
    <article className="product-card">
      <Link href={href} className="product-card__media" aria-label={product.name}>
        {product.image_url ? (
          <SafeImage
            src={product.image_url}
            alt={product.name}
            fill
            skeleton
            sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 25vw"
            className="product-card__img"
          />
        ) : (
          <span className="safe-img__fallback" aria-hidden />
        )}

        <div className="product-card__badges">
          {product.in_stock ? (
            <span className="badge badge--in">{t("product.inStock")}</span>
          ) : (
            <span className="badge badge--out">{t("product.outOfStock")}</span>
          )}
          {badge && <span className="badge badge--sale">{badge}</span>}
        </div>

        <OfferBadge productId={product.id} categoryId={product.category?.id ?? null} />

        {store.logo_url && (
          <SafeImage
            src={store.logo_url}
            alt=""
            width={60}
            height={60}
            className="product-card__store-logo"
          />
        )}
      </Link>

      <div className="product-card__body">
        {product.brand &&
          (brandHref ? (
            <Link href={brandHref} className="product-card__brand">
              {product.brand.name}
            </Link>
          ) : (
            <span className="product-card__brand">{product.brand.name}</span>
          ))}

        <h3 className="product-card__name" dir="auto">
          <Link href={href}>{product.name}</Link>
        </h3>

        {product.description && (
          <p className="product-card__desc">{product.description}</p>
        )}

        <div
          className="rating"
          role="img"
          aria-label={t("product.ratingLabel", {
            avg: product.rating.average.toFixed(1),
            n: product.rating.count,
          })}
        >
          <Stars value={product.rating.average} />
          {product.rating.count > 0 && (
            <span className="rating__value">{product.rating.average.toFixed(1)}</span>
          )}
          <span className="rating__count">({product.rating.count})</span>
        </div>

        <PriceBlock product={product} />

        <ProductCardActions product={product} channels={channels} />
      </div>
    </article>
  );
}
