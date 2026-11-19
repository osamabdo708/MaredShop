"use client";

import { BagIcon } from "@/components/icons";
import { useCart } from "@/components/cart/CartProvider";
import { useI18n } from "@/components/I18nProvider";

export default function OfferOrderButtons() {
  const { openCart } = useCart();
  const { t } = useI18n();

  return (
    <div className="offer-order">
      <button type="button" className="product-card__cart" onClick={openCart}>
        <BagIcon size={18} />
        {t("checkout.title")}
      </button>
    </div>
  );
}
