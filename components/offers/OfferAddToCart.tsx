"use client";

import { useCallback, useState } from "react";
import type { Product } from "@/lib/api";
import { BagIcon } from "@/components/icons";
import AddToCartButton from "@/components/cart/AddToCartButton";
import VariantPickerModal from "@/components/product/VariantPickerModal";
import { useProductStore } from "@/components/StoreScope";
import { useI18n } from "@/components/I18nProvider";

const NO_CHANNELS = { whatsapp: null, telegram: null };

export default function OfferAddToCart({ product }: { product: Product }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const store = useProductStore(product);
  const outOfStock = !product.in_stock || product.stock <= 0;

  if (!product.has_variants) {
    return <AddToCartButton product={product} className="offer-item__cart" />;
  }

  return (
    <>
      <button
        type="button"
        className="product-card__cart offer-item__cart"
        onClick={() => setOpen(true)}
        disabled={outOfStock || !store}
      >
        <BagIcon size={18} />
        {outOfStock ? t("product.unavailable") : t("product.chooseOptions")}
      </button>
      {open && store && (
        <VariantPickerModal
          store={{ ...store, channels: NO_CHANNELS }}
          slug={product.slug}
          name={product.name}
          channels={NO_CHANNELS}
          onClose={close}
        />
      )}
    </>
  );
}
