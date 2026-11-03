"use client";

import { BagIcon } from "@/components/icons";
import { useCart } from "./CartProvider";
import { useI18n } from "@/components/I18nProvider";

export default function CartBadge() {
  const { count, openCart } = useCart();
  const { t } = useI18n();

  return (
    <button
      type="button"
      className="cart-badge"
      onClick={openCart}
      aria-label={t("cart.label", { n: count })}
    >
      <BagIcon size={20} />
      {count > 0 && <span className="cart-badge__count">{count}</span>}
    </button>
  );
}
