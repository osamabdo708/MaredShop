"use client";

import { useCallback, useState } from "react";
import type { Product } from "@/lib/api";
import { BagIcon } from "./icons";
import AddToCartButton from "./cart/AddToCartButton";
import VariantPickerModal from "./product/VariantPickerModal";
import NotifyChannelButtons from "./product/NotifyChannelButtons";
import type { Channels } from "./product/ProductPurchase";
import { useI18n } from "./I18nProvider";

// Cart button on a product card. For products with variants it opens a popup
// to choose the variant first. Out-of-stock cards keep compact notify links.
export default function ProductCardActions({
  product,
  channels,
}: {
  product: Product;
  channels: Channels;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const pick = product.has_variants;
  const outOfStock = !product.in_stock || product.stock <= 0;

  return (
    <>
      {outOfStock && (
        <NotifyChannelButtons
          productName={product.name}
          productId={product.id}
          productUrl={product.url}
          channels={channels}
          compact
        />
      )}

      {pick ? (
        <button
          type="button"
          className="product-card__cart"
          onClick={() => setOpen(true)}
          disabled={outOfStock}
        >
          <BagIcon size={18} />
          {outOfStock ? t("product.unavailable") : t("product.chooseOptions")}
        </button>
      ) : (
        <AddToCartButton product={product} />
      )}

      {open && (
        <VariantPickerModal
          slug={product.slug}
          name={product.name}
          channels={channels}
          onClose={close}
        />
      )}
    </>
  );
}
