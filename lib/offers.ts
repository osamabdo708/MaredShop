import type { Offer, Product } from "./api";
import { formatPrice } from "./format";
import { siteUrl } from "./site";
import type { Translate } from "./i18n/messages";

export function offerTypeLabel(type: Offer["offer_type"], t: Translate) {
  return t(`offerType.${type}` as const);
}

// Short headline for the deal itself, e.g. "خصم 20%" or "الباقة بـ 387 ₪"
export function offerDealLabel(offer: Offer, t: Translate): string | null {
  switch (offer.offer_type) {
    case "product_discount":
      if (offer.discount_value == null) return null;
      return t("deal.discount", {
        value:
          offer.discount_type === "fixed"
            ? formatPrice(offer.discount_value)
            : `${offer.discount_value}%`,
      });
    case "buy_x_get_y":
      if (offer.buy_qty == null || offer.get_qty == null) return null;
      return t("deal.buyGet", { buy: offer.buy_qty, get: offer.get_qty });
    case "bundle":
      if (offer.bundle_price == null) return null;
      return offer.bundle_qty
        ? t("deal.bundleQty", { n: offer.bundle_qty, price: formatPrice(offer.bundle_price) })
        : t("deal.bundle", { price: formatPrice(offer.bundle_price) });
  }
}

// For bundles of the listed products: their combined regular price
export function bundleOriginalTotal(offer: Offer, products: Product[]): number | null {
  if (offer.offer_type !== "bundle" || offer.bundle_price == null) return null;
  if (offer.bundle_qty && offer.bundle_qty !== products.length) return null;
  if (products.length === 0 || products.length !== offer.product_ids.length) return null;

  const total = products.reduce((sum, p) => sum + p.price, 0);
  return total > offer.bundle_price ? total : null;
}

export function offerHref(offer: Offer) {
  return `/offers/${offer.id}`;
}

// Every product an offer refers to (its list plus buy/get/bundle items)
export function offerProductIds(offer: Offer) {
  return [
    ...new Set([
      ...offer.product_ids,
      ...offer.buy_items.map((i) => i.product_id),
      ...offer.get_items.map((i) => i.product_id),
      ...offer.bundle_items.map((i) => i.product_id),
    ]),
  ];
}

// Active and not past its end date
export function isOfferRunning(offer: Offer, now = Date.now()) {
  return offer.is_active && (!offer.ends_at || Date.parse(offer.ends_at) > now);
}

// Whether the offer includes this product, directly or through its category
export function offerIncludes(offer: Offer, product: Pick<Product, "id" | "category">) {
  return (
    offerProductIds(offer).includes(product.id) ||
    (product.category != null && offer.category_ids.includes(product.category.id))
  );
}

export function offerOrderText(offer: Offer) {
  return `مرحباً، أرغب بطلب العرض: ${offer.name}\n${siteUrl(offerHref(offer))}`;
}
