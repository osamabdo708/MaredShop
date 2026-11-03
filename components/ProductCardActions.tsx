"use client";

import { useCallback, useState } from "react";
import type { Product } from "@/lib/api";
import { BagIcon, TelegramIcon, WhatsAppIcon } from "./icons";
import AddToCartButton from "./cart/AddToCartButton";
import VariantPickerModal from "./product/VariantPickerModal";
import type { Channels } from "./product/ProductPurchase";
import { siteUrl } from "@/lib/site";
import { useI18n } from "./I18nProvider";

// Order + cart buttons on a product card. For products with variants every
// button opens a popup to choose the variant first.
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
  const { whatsapp, telegram } = channels;
  const pick = product.has_variants;
  const orderText = `مرحباً، أرغب بشراء: ${product.name}\n${siteUrl(`/product/${product.slug}`)}`;

  return (
    <>
      {(whatsapp || telegram) && (
        <div className="product-card__buy">
          {whatsapp &&
            (pick ? (
              <button type="button" className="buy-btn buy-btn--whatsapp" onClick={() => setOpen(true)}>
                <WhatsAppIcon size={16} />
                {t("product.buyNow")}
              </button>
            ) : (
              <a
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(orderText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="buy-btn buy-btn--whatsapp"
              >
                <WhatsAppIcon size={16} />
                {t("product.buyNow")}
              </a>
            ))}
          {telegram &&
            (pick ? (
              <button type="button" className="buy-btn buy-btn--telegram" onClick={() => setOpen(true)}>
                <TelegramIcon size={16} />
                {t("product.buyNow")}
              </button>
            ) : (
              <a
                href={`https://t.me/${telegram}`}
                target="_blank"
                rel="noopener noreferrer"
                className="buy-btn buy-btn--telegram"
              >
                <TelegramIcon size={16} />
                {t("product.buyNow")}
              </a>
            ))}
        </div>
      )}

      {pick ? (
        <button type="button" className="product-card__cart" onClick={() => setOpen(true)}>
          <BagIcon size={18} />
          {t("product.chooseOptions")}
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
