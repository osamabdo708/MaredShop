import type {
  BundleRecipe,
  BuyXGetYRecipe,
  Offer,
  OfferItem,
  OfferRecipe,
  Product,
  ProductDiscountRecipe,
  WholesaleItem,
  WholesaleRecipe,
} from "./api";
import { formatPrice } from "./format";
import { siteUrl } from "./site";
import { offerPath } from "./paths";
import type { Translate } from "./i18n/messages";

function asItems(value: OfferItem[] | undefined | null): OfferItem[] {
  return Array.isArray(value) ? value : [];
}

function asWholesale(value: WholesaleItem[] | undefined | null): WholesaleItem[] {
  return Array.isArray(value) ? value : [];
}

// Prefer the API recipe; fall back to the flattened fields still sent beside it
export function offerRecipe(offer: Offer): OfferRecipe {
  if (offer.recipe?.type) return offer.recipe;

  if (offer.offer_type === "buy_x_get_y") {
    return {
      type: "buy_x_get_y",
      mode: "same",
      buy_qty: offer.buy_qty,
      get_qty: offer.get_qty,
      product_ids: offer.product_ids,
      buy_items: asItems(offer.buy_items),
      get_items: asItems(offer.get_items),
    };
  }
  if (offer.offer_type === "bundle") {
    return {
      type: "bundle",
      mode: asItems(offer.bundle_items).length > 0 ? "set" : "pool",
      bundle_qty: offer.bundle_qty,
      bundle_price: offer.bundle_price,
      product_ids: offer.product_ids,
      bundle_items: asItems(offer.bundle_items),
    };
  }
  if (offer.offer_type === "wholesale") {
    return {
      type: "wholesale",
      product_ids: offer.product_ids,
      items: asWholesale(offer.quantity_price_items),
    };
  }
  return {
    type: "product_discount",
    discount_type: offer.discount_type,
    discount_value: offer.discount_value,
    product_ids: offer.product_ids,
  };
}

export function asDiscountRecipe(offer: Offer): ProductDiscountRecipe | null {
  const recipe = offerRecipe(offer);
  return recipe.type === "product_discount" ? recipe : null;
}

export function asBxgyRecipe(offer: Offer): BuyXGetYRecipe | null {
  const recipe = offerRecipe(offer);
  return recipe.type === "buy_x_get_y" ? recipe : null;
}

export type BxgyView = {
  mode: BuyXGetYRecipe["mode"];
  buyQty: number | null;
  getQty: number | null;
  buyItems: OfferItem[];
  getItems: OfferItem[];
};

function qtyItem(productId: string, qty: number | null): OfferItem {
  return { product_id: productId, qty: Math.max(1, qty ?? 1), name: null };
}

// Follow the API recipe. Pool is a mix: any buy_qty from product_ids, get_qty free
// from that same mix — not “the cheapest SKU”.
export function resolveBxgyView(offer: Offer): BxgyView | null {
  const recipe = asBxgyRecipe(offer);
  if (!recipe) return null;

  const buyQty = recipe.buy_qty;
  const getQty = recipe.get_qty;
  const catalog = (recipe.product_ids?.length ? recipe.product_ids : offer.product_ids) ?? [];
  const buyItems = asItems(recipe.buy_items);
  const getItems = asItems(recipe.get_items);
  const mix = catalog.map((id) => qtyItem(id, 1));

  if (recipe.mode === "same" || catalog.length <= 1) {
    const id = catalog[0];
    return {
      mode: "same",
      buyQty,
      getQty,
      buyItems: buyItems.length ? buyItems : id ? [qtyItem(id, buyQty)] : [],
      getItems: getItems.length ? getItems : id ? [qtyItem(id, getQty)] : [],
    };
  }

  if (
    recipe.mode === "cross" ||
    (buyItems.length > 0 &&
      getItems.length > 0 &&
      buyItems.map((item) => item.product_id).sort().join("|") !==
        getItems.map((item) => item.product_id).sort().join("|"))
  ) {
    return {
      mode: "cross",
      buyQty,
      getQty,
      buyItems:
        buyItems.length > 0
          ? buyItems
          : catalog.length === 2
            ? [qtyItem(catalog[0], buyQty)]
            : mix,
      getItems:
        getItems.length > 0
          ? getItems
          : catalog.length === 2
            ? [qtyItem(catalog[1], getQty)]
            : [],
    };
  }

  // Two products with no buy/get lines: buy the first, get the second.
  // A larger mix stays pool (any N, get M from the same list — not the cheapest).
  if (catalog.length === 2) {
    return {
      mode: "cross",
      buyQty,
      getQty,
      buyItems: [qtyItem(catalog[0], buyQty)],
      getItems: [qtyItem(catalog[1], getQty)],
    };
  }

  return {
    mode: "pool",
    buyQty,
    getQty,
    buyItems: mix,
    getItems: mix,
  };
}

export function asBundleRecipe(offer: Offer): BundleRecipe | null {
  const recipe = offerRecipe(offer);
  return recipe.type === "bundle" ? recipe : null;
}

export type BundleView = {
  mode: BundleRecipe["mode"];
  items: OfferItem[];
  bundleQty: number | null;
  bundlePrice: number | null;
};

// Set with line items, or a single product × bundle_qty, uses the + + = diagram.
// Several products with no lines stay a pool: pick any N at the bundle price.
export function resolveBundleView(offer: Offer): BundleView | null {
  const recipe = asBundleRecipe(offer);
  if (!recipe) return null;

  const catalog = (recipe.product_ids?.length ? recipe.product_ids : offer.product_ids) ?? [];
  const lines = asItems(recipe.bundle_items);

  if (lines.length > 0) {
    return {
      mode: "set",
      items: lines,
      bundleQty: recipe.bundle_qty ?? lines.reduce((sum, line) => sum + Math.max(1, line.qty || 1), 0),
      bundlePrice: recipe.bundle_price,
    };
  }

  if (catalog.length === 1 && recipe.bundle_qty && recipe.bundle_qty > 1) {
    return {
      mode: "set",
      items: [qtyItem(catalog[0], recipe.bundle_qty)],
      bundleQty: recipe.bundle_qty,
      bundlePrice: recipe.bundle_price,
    };
  }

  return {
    mode: "pool",
    items: catalog.map((id) => qtyItem(id, 1)),
    bundleQty: recipe.bundle_qty,
    bundlePrice: recipe.bundle_price,
  };
}

export function asWholesaleRecipe(offer: Offer): WholesaleRecipe | null {
  const recipe = offerRecipe(offer);
  return recipe.type === "wholesale" ? recipe : null;
}

export function offerTypeLabel(type: Offer["offer_type"], t: Translate) {
  if (type === "wholesale") return t("offerType.wholesale");
  if (type === "buy_x_get_y") return t("offerType.buy_x_get_y");
  if (type === "bundle") return t("offerType.bundle");
  return t("offerType.product_discount");
}

function wholesaleDeal(items: WholesaleItem[]): string | null {
  const breaks = items[0]?.breaks;
  if (!breaks?.length) return null;
  return `سعر جملة: ${breaks
    .map((row) => `${row.qty} × ${Math.floor(row.unit_price)}₪ = ${row.total_price}₪`)
    .join(" · ")}`;
}

// Short headline for the deal itself, e.g. "خصم 20%" or "أي 3 قطع بـ 400 ₪"
export function offerDealLabel(offer: Offer, t: Translate): string | null {
  const recipe = offerRecipe(offer);

  switch (recipe.type) {
    case "product_discount": {
      if (recipe.discount_value == null) return null;
      return t("deal.discount", {
        value:
          recipe.discount_type === "fixed"
            ? formatPrice(recipe.discount_value)
            : `${recipe.discount_value}%`,
      });
    }
    case "buy_x_get_y": {
      const view = resolveBxgyView(offer);
      if (!view || view.buyQty == null || view.getQty == null) return offer.summary;
      if (view.mode === "pool") {
        return offer.summary || t("deal.buyGetPool", { buy: view.buyQty, get: view.getQty });
      }
      if (view.mode === "same") {
        return t("deal.buyGetSame", { buy: view.buyQty, get: view.getQty });
      }
      return t("deal.buyGet", { buy: view.buyQty, get: view.getQty });
    }
    case "bundle": {
      const view = resolveBundleView(offer);
      if (!view || view.bundlePrice == null) return offer.summary;
      if (view.mode === "pool" && view.bundleQty) {
        return t("deal.bundleAny", { n: view.bundleQty, price: formatPrice(view.bundlePrice) });
      }
      if (view.mode === "set" && view.bundleQty) {
        return t("deal.bundleQty", { n: view.bundleQty, price: formatPrice(view.bundlePrice) });
      }
      return t("deal.bundle", { price: formatPrice(view.bundlePrice) });
    }
    case "wholesale":
      return wholesaleDeal(recipe.items) ?? offer.summary ?? t("deal.wholesale");
  }
}

// For a fixed bundle set: combined regular price of the listed quantities
export function bundleOriginalTotal(offer: Offer, products: Product[]): number | null {
  const view = resolveBundleView(offer);
  if (!view || view.bundlePrice == null || view.mode !== "set" || view.items.length === 0) {
    return null;
  }

  const byId = new Map(products.map((p) => [p.id, p]));
  let total = 0;
  for (const line of view.items) {
    const product = byId.get(line.product_id);
    if (!product) return null;
    total += product.price * Math.max(1, line.qty || 1);
  }
  return total > view.bundlePrice ? total : null;
}

export function offerHref(offer: Offer, storeSlug: string) {
  return offerPath(storeSlug, offer.id);
}

export function offerListedIds(offer: Offer) {
  const recipe = offerRecipe(offer);
  if (recipe.product_ids?.length) return recipe.product_ids;
  return offer.product_ids ?? [];
}

// Every product an offer refers to (its list plus buy/get/bundle/wholesale items)
export function offerProductIds(offer: Offer) {
  const recipe = offerRecipe(offer);
  const extra =
    recipe.type === "buy_x_get_y"
      ? [...recipe.buy_items, ...recipe.get_items]
      : recipe.type === "bundle"
        ? recipe.bundle_items
        : recipe.type === "wholesale"
          ? recipe.items
          : [];
  return [
    ...new Set([
      ...offerListedIds(offer),
      ...extra.map((item) => item.product_id),
    ]),
  ];
}

// Active, already started, and not past its end date
export function isOfferRunning(offer: Offer, now = Date.now()) {
  if (!offer.is_active) return false;
  const start = offer.starts_at ? Date.parse(offer.starts_at) : NaN;
  if (Number.isFinite(start) && start > now) return false;
  const end = offer.ends_at ? Date.parse(offer.ends_at) : NaN;
  if (Number.isFinite(end) && end <= now) return false;
  return true;
}

// Whether the offer includes this product, directly or through its category
export function offerIncludes(offer: Offer, product: Pick<Product, "id" | "category">) {
  return (
    offerProductIds(offer).includes(product.id) ||
    (product.category != null && offer.category_ids.includes(product.category.id))
  );
}

export function offerOrderText(offer: Offer, storeSlug: string) {
  return `مرحباً، أرغب بطلب العرض: ${offer.name}\n${siteUrl(offerHref(offer, storeSlug))}`;
}
