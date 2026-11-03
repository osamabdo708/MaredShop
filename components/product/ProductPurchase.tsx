"use client";

import { useState } from "react";
import type { ProductDetail } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import SafeImage from "@/components/SafeImage";
import { BagIcon, TelegramIcon, WhatsAppIcon } from "@/components/icons";
import { useCart } from "@/components/cart/CartProvider";
import type { VariantSelection } from "./useVariantSelection";
import { siteUrl } from "@/lib/site";
import { useI18n } from "@/components/I18nProvider";

export type Channels = { whatsapp: string | null; telegram: string | null };

// Price, options, quantity and order buttons. Shared by the product page
// and the variant popup on product cards.
export default function ProductPurchase({
  product,
  selection,
  channels,
  onAdded,
}: {
  product: ProductDetail;
  selection: VariantSelection;
  channels: Channels;
  onAdded?: () => void;
}) {
  const { addItem } = useCart();
  const { t } = useI18n();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const {
    hasVariants,
    selected,
    select,
    isAvailable,
    variant,
    price,
    finalPrice,
    onSale,
    range,
    inStock,
    stock,
    sku,
    canBuy,
    label,
  } = selection;

  const maxQty = Math.max(1, stock || 1);
  // Switching to a variant with less stock shouldn't leave the quantity above it
  const qty = Math.min(quantity, maxQty);
  const missing = hasVariants && !variant;

  const orderText = [
    `مرحباً، أرغب بشراء: ${product.name}`,
    label,
    `الكمية: ${qty}`,
    siteUrl(`/product/${product.slug}`),
  ]
    .filter(Boolean)
    .join("\n");

  function addToCart() {
    if (!canBuy) return;
    addItem(
      {
        id: variant ? `${product.id}:${variant.id}` : product.id,
        slug: product.slug,
        name: label ? `${product.name} (${label})` : product.name,
        price: finalPrice,
        image_url: variant?.image_url ?? product.image_url,
      },
      qty,
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
    onAdded?.();
  }

  return (
    <>
      <div className="pdp__price">
        {range ? (
          <span className="pdp__price-current">
            {formatPrice(range.min)} – {formatPrice(range.max)}
          </span>
        ) : (
          <>
            <span className="pdp__price-current">{formatPrice(finalPrice)}</span>
            {onSale && (
              <>
                <del className="pdp__price-old">{formatPrice(price)}</del>
                <span className="pdp__save">
                  {t("product.save", { amount: formatPrice(price - finalPrice) })}
                </span>
              </>
            )}
          </>
        )}
      </div>

      <div className="pdp__meta">
        <span className={`pdp__stock${inStock ? "" : " pdp__stock--out"}`}>
          {inStock ? t("product.inStock") : t("product.outOfStock")}
        </span>
        {sku && <span className="pdp__sku">SKU: {sku}</span>}
      </div>

      {hasVariants &&
        product.options.map((option, i) => (
          <div key={option.name} className="pdp__option">
            <div className="pdp__option-head">
              <span className="pdp__option-name">{option.name}:</span>
              <span className="pdp__option-value">{selected[i] ?? t("product.choose")}</span>
            </div>
            <div className="pdp__values">
              {option.values.map(({ value, image_url }) => {
                const active = selected[i] === value;
                const available = isAvailable(i, value);
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => select(i, value)}
                    className={`pdp__value${image_url ? " pdp__value--swatch" : ""}${active ? " pdp__value--active" : ""}${available ? "" : " pdp__value--unavailable"}`}
                    aria-pressed={active}
                    title={value}
                  >
                    {image_url ? (
                      <span className="pdp__swatch">
                        <SafeImage src={image_url} alt={value} fill sizes="56px" className="pdp__swatch-img" />
                      </span>
                    ) : (
                      value
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

      {missing && product.in_stock && (
        <p className="pdp__hint">
          {t("product.pleaseChoose", {
            options: product.options.map((o) => o.name).join(t("product.and")),
          })}
        </p>
      )}

      {canBuy && (
        <div className="pdp__qty">
          <span className="pdp__option-name">{t("product.quantity")}</span>
          <div className="qty">
            <button
              type="button"
              onClick={() => setQuantity(Math.min(maxQty, qty + 1))}
              disabled={qty >= maxQty}
              aria-label={t("common.increase")}
            >
              +
            </button>
            <span className="qty__value">{qty}</span>
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, qty - 1))}
              disabled={qty <= 1}
              aria-label={t("common.decrease")}
            >
              −
            </button>
          </div>
        </div>
      )}

      <div className="pdp__actions">
        <button
          type="button"
          className="product-card__cart pdp__cart"
          onClick={addToCart}
          disabled={!canBuy}
        >
          <BagIcon size={20} />
          {!inStock
            ? t("product.unavailable")
            : missing
              ? t("product.chooseOptionsFirst")
              : added
                ? t("product.added")
                : t("product.addToCart")}
        </button>

        {inStock && (channels.whatsapp || channels.telegram) && (
          <div className="product-card__buy">
            {channels.whatsapp && (
              <BuyLink
                href={`https://wa.me/${channels.whatsapp}?text=${encodeURIComponent(orderText)}`}
                disabled={!canBuy}
                className="buy-btn--whatsapp"
              >
                <WhatsAppIcon size={18} />
                {t("product.buyWhatsapp")}
              </BuyLink>
            )}
            {channels.telegram && (
              <BuyLink
                href={`https://t.me/${channels.telegram}`}
                disabled={!canBuy}
                className="buy-btn--telegram"
              >
                <TelegramIcon size={18} />
                {t("product.buyTelegram")}
              </BuyLink>
            )}
          </div>
        )}
      </div>
    </>
  );
}

// External order link that turns into a disabled button until it can be used
function BuyLink({
  href,
  disabled,
  className,
  children,
}: {
  href: string;
  disabled: boolean;
  className: string;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <button type="button" className={`buy-btn ${className}`} disabled>
        {children}
      </button>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`buy-btn ${className}`}>
      {children}
    </a>
  );
}
