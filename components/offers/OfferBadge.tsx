"use client";

import { useInOffer } from "./OfferProductsProvider";
import { useI18n } from "@/components/I18nProvider";

const OFFER_ICON = "https://cdn-icons-png.flaticon.com/512/3258/3258504.png";

// Offer icon on a product card's image, shown when the product is in an offer
export default function OfferBadge({
  productId,
  categoryId,
}: {
  productId: string;
  categoryId: string | null;
}) {
  const { t } = useI18n();
  if (!useInOffer(productId, categoryId)) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={OFFER_ICON}
      alt={t("product.offerBadge")}
      title={t("product.offerBadge")}
      width={44}
      height={44}
      loading="lazy"
      className="product-card__offer"
    />
  );
}
