"use client";

import { useCallback, useState } from "react";
import type { Product } from "@/lib/api";
import { BagIcon } from "@/components/icons";
import AddToCartButton from "@/components/cart/AddToCartButton";
import VariantPickerModal from "@/components/product/VariantPickerModal";
import { useI18n } from "@/components/I18nProvider";

export default function OfferAddToCart({ product }: { product: Product }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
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
        disabled={outOfStock}
      >
        <BagIcon size={18} />
        {outOfStock ? t("product.unavailable") : t("product.chooseOptions")}
      </button>
      {open && (
        <VariantPickerModal
          slug={product.slug}
          name={product.name}
          channels={{ whatsapp: null, telegram: null }}
          onClose={close}
        />
      )}
    </>
  );
}
