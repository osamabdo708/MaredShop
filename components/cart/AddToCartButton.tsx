"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/api";
import { BagIcon } from "@/components/icons";
import { useCart } from "./CartProvider";
import { useI18n } from "@/components/I18nProvider";

export default function AddToCartButton({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const { addItem } = useCart();
  const { t } = useI18n();
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1500);
    return () => clearTimeout(t);
  }, [added]);

  const price =
    product.sale_price != null && product.sale_price < product.price
      ? product.sale_price
      : product.price;

  return (
    <button
      type="button"
      className={["product-card__cart", className].filter(Boolean).join(" ")}
      disabled={!product.in_stock}
      onClick={() => {
        addItem({
          id: product.id,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          price,
          listPrice: product.price,
          categoryId: product.category?.id ?? null,
          image_url: product.image_url,
        });
        setAdded(true);
      }}
    >
      <BagIcon size={18} />
      {!product.in_stock
        ? t("product.unavailable")
        : added
          ? t("product.added")
          : t("product.addToCart")}
    </button>
  );
}
