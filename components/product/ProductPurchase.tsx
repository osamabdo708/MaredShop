"use client";

import { useState } from "react";
import type { ProductDetail } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { productTiers } from "@/lib/wholesale";
import SafeImage from "@/components/SafeImage";
import { BagIcon } from "@/components/icons";
import { useCart } from "@/components/cart/CartProvider";
import { useProductStore, type Channels } from "@/components/StoreScope";
import type { VariantSelection } from "./useVariantSelection";
import NotifyChannelButtons from "./NotifyChannelButtons";
import { useI18n } from "@/components/I18nProvider";

export type { Channels };

// Price, options, quantity and order buttons. Shared by the product page
// and the variant popup on product cards.
export default function ProductPurchase({
  product,
  selection,
  channels,
  onAdded,
  allowNotify = false,
}: {
  product: ProductDetail;
  selection: VariantSelection;
  channels: Channels;
  onAdded?: () => void;
  /** Product page only — listing cards keep "unavailable", no notify */
  allowNotify?: boolean;
}) {
  const { addItem } = useCart();
  const store = useProductStore(product);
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

  const showNotify =
    allowNotify &&
    (!hasVariants
      ? !product.in_stock || product.stock <= 0
      : variant
        ? !variant.in_stock || variant.stock <= 0
        : !product.variants.some((v) => v.in_stock && v.stock > 0));
  const notifyVariantLabel =
    variant && hasVariants
      ? product.options
          .map((o, i) => (selected[i] ? `${o.name}: ${selected[i]}` : null))
          .filter(Boolean)
          .join(" / ")
      : null;

  function addToCart() {
    if (!canBuy || !store) return;
    const selected_variants: Record<string, string> = {};
    if (hasVariants) {
      product.options.forEach((option, i) => {
        const value = selected[i];
        if (value) selected_variants[option.name] = value;
      });
    }
    addItem(
      {
        id: variant ? `${product.id}:${variant.id}` : product.id,
        productId: product.id,
        slug: product.slug,
        name: label ? `${product.name} (${label})` : product.name,
        price: finalPrice,
        listPrice: price,
        categoryId: product.category?.id ?? null,
        image_url: variant?.image_url ?? product.image_url,
        selected_variants: Object.keys(selected_variants).length ? selected_variants : undefined,
        storeSlug: store.slug,
        storeName: store.name,
        storeLogo: store.logo_url,
        wholesaleTiers: productTiers(product, hasVariants ? variant : null),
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

      {missing && product.in_stock && !showNotify && (
        <p className="pdp__hint">
          {t("product.pleaseChoose", {
            options: product.options.map((o) => o.name).join(t("product.and")),
          })}
        </p>
      )}

      {showNotify ? (
        <>
          <NotifyChannelButtons
            productName={product.name}
            productId={product.id}
            productUrl={product.url}
            variantLabel={notifyVariantLabel}
            channels={channels}
          />
          {hasVariants && !variant && (
            <p className="pdp__hint">{t("notify.pickHint")}</p>
          )}
        </>
      ) : (
        <>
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
          </div>
        </>
      )}
    </>
  );
}
