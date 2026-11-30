import type { Offer, WholesaleBreak } from "./api";
import { formatPrice } from "./format";
import {
  isOfferRunning,
  offerIncludes,
  offerRecipe,
  resolveBundleView,
  resolveBxgyView,
} from "./offers";

export type CartPricingItem = {
  id: string;
  productId: string;
  price: number;
  quantity: number;
  listPrice?: number;
  categoryId?: string | null;
  isGift?: boolean;
  giftOfferId?: string;
  giftLabel?: string;
  slug?: string;
  name?: string;
  image_url?: string | null;
};

export type PricedCartLine<T extends CartPricingItem = CartPricingItem> = {
  item: T;
  originalSubtotal: number;
  subtotal: number;
  freeQty: number;
  offerName: string | null;
};

export type CartNextDeal = {
  addQty: number;
  have: number;
  need: number;
  summary: string;
};

export type PricedCart<T extends CartPricingItem = CartPricingItem> = {
  lines: PricedCartLine<T>[];
  originalTotal: number;
  total: number;
  savings: number;
  offerNote: string | null;
  appliedNames: string[];
  /** Each applied offer with what it saved (several offers can apply at once) */
  appliedSavings: { name: string; savings: number }[];
  nextDeal: CartNextDeal | null;
};

type Unit = {
  key: string;
  lineId: string;
  productId: string;
  categoryId: string | null;
  price: number;
  listPrice: number;
  allocated: boolean;
  charge: number;
  free: boolean;
  isGift: boolean;
  offerName: string | null;
};

type Plan = {
  offerId: string;
  offerName: string;
  summary: string;
  savings: number;
  apply: (units: Unit[]) => void;
};

function money(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function splitMoney(total: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  const sum = weights.reduce((a, b) => a + b, 0);
  const parts =
    sum <= 0
      ? weights.map(() => money(total / weights.length))
      : weights.map((weight) => money((total * weight) / sum));
  const head = parts.slice(0, -1).reduce((a, b) => a + b, 0);
  parts[parts.length - 1] = money(total - head);
  return parts;
}

function matchesOffer(offer: Offer, item: Pick<CartPricingItem, "productId" | "categoryId">) {
  return offerIncludes(offer, {
    id: item.productId,
    category: item.categoryId ? { id: item.categoryId, name: "" } : null,
  });
}

function expandUnits(items: CartPricingItem[]): Unit[] {
  const units: Unit[] = [];
  for (const item of items) {
    const gift = Boolean(item.isGift);
    for (let i = 0; i < item.quantity; i++) {
      units.push({
        key: `${item.id}#${i}`,
        lineId: item.id,
        productId: item.productId,
        categoryId: item.categoryId ?? null,
        price: item.price,
        listPrice: item.listPrice && item.listPrice > 0 ? item.listPrice : item.price,
        allocated: gift,
        charge: gift ? 0 : item.price,
        free: gift,
        isGift: gift,
        offerName: gift ? item.giftLabel || "مجاناً" : null,
      });
    }
  }
  return units;
}

function openUnits(units: Unit[]) {
  return units.filter((unit) => !unit.allocated);
}

function byProduct(units: Unit[], productId: string) {
  return units.filter((unit) => unit.productId === productId);
}

function labelFor(offer: Offer) {
  return (offer.summary && offer.summary.trim()) || offer.name;
}

function mark(
  units: Unit[],
  keys: Set<string>,
  charges: Map<string, number>,
  offer: Offer,
  freeKeys?: Set<string>,
) {
  const name = labelFor(offer);
  for (const unit of units) {
    if (!keys.has(unit.key)) continue;
    unit.allocated = true;
    unit.charge = charges.get(unit.key) ?? 0;
    unit.free = freeKeys?.has(unit.key) ?? unit.charge === 0;
    unit.offerName = name;
  }
}

function wholesaleUnitPrice(breaks: WholesaleBreak[], qty: number) {
  const eligible = breaks.filter((row) => qty >= row.qty).sort((a, b) => b.qty - a.qty);
  return eligible[0]?.unit_price ?? null;
}

function planDiscount(offer: Offer, units: Unit[]): Plan | null {
  const recipe = offerRecipe(offer);
  if (recipe.type !== "product_discount" || recipe.discount_value == null) return null;
  const open = openUnits(units).filter((unit) =>
    matchesOffer(offer, { productId: unit.productId, categoryId: unit.categoryId }),
  );
  if (!open.length) return null;

  const charges = new Map<string, number>();
  let savings = 0;
  for (const unit of open) {
    const discounted =
      recipe.discount_type === "fixed"
        ? unit.listPrice - recipe.discount_value
        : unit.listPrice * (1 - recipe.discount_value / 100);
    const next = money(Math.max(0, discounted));
    if (next >= unit.price - 0.001) continue;
    charges.set(unit.key, next);
    savings += unit.price - next;
  }
  if (savings <= 0.001) return null;
  const keys = new Set(charges.keys());
  return {
    offerId: offer.id,
    offerName: offer.name,
    summary: labelFor(offer),
    savings: money(savings),
    apply: (all) => mark(all, keys, charges, offer),
  };
}

function planWholesale(offer: Offer, units: Unit[]): Plan | null {
  const recipe = offerRecipe(offer);
  if (recipe.type !== "wholesale" || recipe.items.length === 0) return null;
  const open = openUnits(units);
  const charges = new Map<string, number>();
  let savings = 0;

  for (const row of recipe.items) {
    const pool = byProduct(open, row.product_id);
    if (!pool.length) continue;
    const unitPrice = wholesaleUnitPrice(row.breaks, pool.length);
    if (unitPrice == null) continue;
    for (const unit of pool) {
      const next = money(unitPrice);
      if (next >= unit.price - 0.001) continue;
      charges.set(unit.key, next);
      savings += unit.price - next;
    }
  }
  if (savings <= 0.001) return null;
  const keys = new Set(charges.keys());
  return {
    offerId: offer.id,
    offerName: offer.name,
    summary: labelFor(offer),
    savings: money(savings),
    apply: (all) => mark(all, keys, charges, offer),
  };
}

function planBundlePool(offer: Offer, units: Unit[]): Plan | null {
  const view = resolveBundleView(offer);
  if (!view || view.mode !== "pool" || !view.bundleQty || view.bundlePrice == null) return null;
  const ids = new Set(
    view.items.map((item) => item.product_id).filter(Boolean).length
      ? view.items.map((item) => item.product_id)
      : offer.product_ids,
  );
  const open = openUnits(units)
    .filter((unit) => (ids.size ? ids.has(unit.productId) : matchesOffer(offer, unit)))
    .sort((a, b) => b.price - a.price);
  const sets = Math.floor(open.length / view.bundleQty);
  if (sets < 1) return null;
  const taken = open.slice(0, sets * view.bundleQty);
  const original = taken.reduce((sum, unit) => sum + unit.price, 0);
  const bundleTotal = view.bundlePrice * sets;
  if (original <= bundleTotal + 0.001) return null;
  const parts = splitMoney(bundleTotal, taken.map((unit) => unit.price));
  const charges = new Map(taken.map((unit, i) => [unit.key, parts[i]]));
  const keys = new Set(taken.map((unit) => unit.key));
  return {
    offerId: offer.id,
    offerName: offer.name,
    summary: labelFor(offer),
    savings: money(original - bundleTotal),
    apply: (all) => mark(all, keys, charges, offer),
  };
}

function planBundleSet(offer: Offer, units: Unit[]): Plan | null {
  const view = resolveBundleView(offer);
  if (!view || view.mode !== "set" || !view.items.length || view.bundlePrice == null) return null;
  const open = openUnits(units);
  const remaining = new Map<string, Unit[]>();
  for (const unit of open) {
    const list = remaining.get(unit.productId) ?? [];
    list.push(unit);
    remaining.set(unit.productId, list);
  }
  let sets = Infinity;
  for (const line of view.items) {
    const have = remaining.get(line.product_id)?.length ?? 0;
    const need = Math.max(1, line.qty || 1);
    sets = Math.min(sets, Math.floor(have / need));
  }
  if (!Number.isFinite(sets) || sets < 1) return null;

  const taken: Unit[] = [];
  for (const line of view.items) {
    const need = Math.max(1, line.qty || 1) * sets;
    const pool = remaining.get(line.product_id) ?? [];
    taken.push(...pool.slice(0, need));
  }
  const original = taken.reduce((sum, unit) => sum + unit.price, 0);
  const bundleTotal = view.bundlePrice * sets;
  if (original <= bundleTotal + 0.001) return null;
  const parts = splitMoney(bundleTotal, taken.map((unit) => unit.price));
  const charges = new Map(taken.map((unit, i) => [unit.key, parts[i]]));
  const keys = new Set(taken.map((unit) => unit.key));
  return {
    offerId: offer.id,
    offerName: offer.name,
    summary: labelFor(offer),
    savings: money(original - bundleTotal),
    apply: (all) => mark(all, keys, charges, offer),
  };
}

function planBxgySame(offer: Offer, units: Unit[]): Plan | null {
  const view = resolveBxgyView(offer);
  if (!view || view.mode !== "same" || view.buyQty == null || view.getQty == null) return null;
  const cycle = view.buyQty + view.getQty;
  if (cycle <= view.getQty) return null;
  const ids = new Set(
    (view.buyItems.length ? view.buyItems : view.getItems).map((item) => item.product_id),
  );
  if (ids.size === 0) offer.product_ids.forEach((id) => ids.add(id));

  const charges = new Map<string, number>();
  const freeKeys = new Set<string>();
  let savings = 0;
  const open = openUnits(units);
  const productIds = ids.size ? ids : new Set(open.map((unit) => unit.productId));

  for (const productId of productIds) {
    const pool = byProduct(open, productId).sort((a, b) => a.price - b.price);
    const sets = Math.floor(pool.length / cycle);
    const freeCount = sets * view.getQty;
    if (freeCount < 1) continue;
    const used = pool.slice(0, sets * cycle);
    for (const unit of used.slice(0, freeCount)) {
      charges.set(unit.key, 0);
      freeKeys.add(unit.key);
      savings += unit.price;
    }
    for (const unit of used.slice(freeCount)) {
      charges.set(unit.key, unit.price);
    }
  }
  if (savings <= 0.001) return null;
  const keys = new Set(charges.keys());
  return {
    offerId: offer.id,
    offerName: offer.name,
    summary: labelFor(offer),
    savings: money(savings),
    apply: (all) => mark(all, keys, charges, offer, freeKeys),
  };
}

function planBxgyPool(offer: Offer, units: Unit[]): Plan | null {
  const view = resolveBxgyView(offer);
  if (!view || view.mode !== "pool" || view.buyQty == null || view.getQty == null) return null;
  const cycle = view.buyQty + view.getQty;
  if (cycle <= view.getQty) return null;
  const ids = new Set(offer.product_ids);
  view.buyItems.forEach((item) => ids.add(item.product_id));
  view.getItems.forEach((item) => ids.add(item.product_id));
  const open = openUnits(units)
    .filter((unit) => (ids.size ? ids.has(unit.productId) : matchesOffer(offer, unit)))
    .sort((a, b) => a.price - b.price);
  const sets = Math.floor(open.length / cycle);
  const freeCount = sets * view.getQty;
  if (freeCount < 1) return null;
  const used = open.slice(0, sets * cycle);
  const free = used.slice(0, freeCount);
  const charges = new Map(used.map((unit) => [unit.key, unit.price]));
  for (const unit of free) charges.set(unit.key, 0);
  const keys = new Set(used.map((unit) => unit.key));
  const savings = free.reduce((sum, unit) => sum + unit.price, 0);
  return {
    offerId: offer.id,
    offerName: offer.name,
    summary: labelFor(offer),
    savings: money(savings),
    apply: (all) => mark(all, keys, charges, offer, new Set(free.map((unit) => unit.key))),
  };
}

function planBxgyCross(offer: Offer, units: Unit[]): Plan | null {
  const view = resolveBxgyView(offer);
  if (!view || view.mode !== "cross" || !view.buyItems.length || !view.getItems.length) return null;
  const paid = units.filter((unit) => !unit.isGift);
  let sets = Infinity;
  for (const line of view.buyItems) {
    const have = paid.filter((unit) => unit.productId === line.product_id).length;
    const need = Math.max(1, line.qty || 1);
    sets = Math.min(sets, Math.floor(have / need));
  }
  if (!Number.isFinite(sets) || sets < 1) return null;

  const taken: Unit[] = [];
  for (const line of view.getItems) {
    const need = Math.max(1, line.qty || view.getQty || 1) * sets;
    const alreadyFree = units.filter(
      (unit) => unit.productId === line.product_id && (unit.free || unit.isGift),
    ).length;
    const still = Math.max(0, need - alreadyFree);
    if (still < 1) continue;
    const pool = openUnits(paid)
      .filter((unit) => unit.productId === line.product_id)
      .sort((a, b) => a.price - b.price);
    taken.push(...pool.slice(0, still));
  }
  if (!taken.length) return null;
  const charges = new Map(taken.map((unit) => [unit.key, 0]));
  const keys = new Set(taken.map((unit) => unit.key));
  const savings = taken.reduce((sum, unit) => sum + unit.price, 0);
  return {
    offerId: offer.id,
    offerName: offer.name,
    summary: labelFor(offer),
    savings: money(savings),
    apply: (all) => mark(all, keys, charges, offer, keys),
  };
}

function plansFor(offer: Offer, units: Unit[]): Plan[] {
  const recipe = offerRecipe(offer);
  if (recipe.type === "product_discount") return [planDiscount(offer, units)].filter(Boolean) as Plan[];
  if (recipe.type === "wholesale") return [planWholesale(offer, units)].filter(Boolean) as Plan[];
  if (recipe.type === "bundle") {
    return [planBundlePool(offer, units), planBundleSet(offer, units)].filter(Boolean) as Plan[];
  }
  return [
    planBxgySame(offer, units),
    planBxgyPool(offer, units),
    planBxgyCross(offer, units),
  ].filter(Boolean) as Plan[];
}

function nextDealFor(items: CartPricingItem[], offers: Offer[], units: Unit[]): CartNextDeal | null {
  let best: CartNextDeal | null = null;
  const leftover = openUnits(units);

  for (const offer of offers) {
    const recipe = offerRecipe(offer);
    if (recipe.type === "bundle") {
      const view = resolveBundleView(offer);
      if (!view?.bundleQty) continue;
      const ids = new Set(
        (view.items.length ? view.items.map((item) => item.product_id) : offer.product_ids).filter(Boolean),
      );
      const have = leftover.filter((unit) =>
        ids.size ? ids.has(unit.productId) : matchesOffer(offer, unit),
      ).length;
      const toward = have % view.bundleQty;
      if (have === 0 || toward === 0) continue;
      const addQty = view.bundleQty - toward;
      if (!best || addQty < best.addQty) {
        best = { addQty, have: toward, need: view.bundleQty, summary: labelFor(offer) };
      }
    }
    if (recipe.type === "buy_x_get_y") {
      const view = resolveBxgyView(offer);
      if (!view?.buyQty || !view.getQty) continue;
      const paidItems = items.filter((item) => !item.isGift);
      const summary = labelFor(offer);

      if (view.mode === "cross" && view.buyItems.length) {
        let sets = Infinity;
        for (const line of view.buyItems) {
          const lineNeed = Math.max(1, line.qty || 1);
          sets = Math.min(sets, Math.floor(paidQtyOf(paidItems, line.product_id) / lineNeed));
        }
        if (!Number.isFinite(sets)) sets = 0;
        let have = 0;
        let need = 0;
        let missing = 0;
        for (const line of view.buyItems) {
          const lineNeed = Math.max(1, line.qty || 1);
          const leftoverPaid = paidQtyOf(paidItems, line.product_id) - sets * lineNeed;
          need += lineNeed;
          have += leftoverPaid;
          missing += Math.max(0, lineNeed - leftoverPaid);
        }
        if (have === 0 || missing === 0) continue;
        if (!best || missing < best.addQty) {
          best = { addQty: missing, have, need, summary };
        }
        continue;
      }

      if (view.mode === "same") {
        const productId = view.buyItems[0]?.product_id || offer.product_ids[0];
        if (!productId) continue;
        const paid = paidQtyOf(paidItems, productId);
        if (paid === 0) continue;
        const toward = paid % view.buyQty;
        if (toward === 0) continue;
        const addQty = view.buyQty - toward;
        if (!best || addQty < best.addQty) {
          best = { addQty, have: toward, need: view.buyQty, summary };
        }
        continue;
      }

      const cycle = view.buyQty + view.getQty;
      const ids = new Set(offer.product_ids);
      const have = leftover.filter((unit) =>
        ids.size ? ids.has(unit.productId) : matchesOffer(offer, unit),
      ).length;
      const toward = have % cycle;
      if (have === 0 || toward === 0) continue;
      const addQty = cycle - toward;
      if (!best || addQty < best.addQty) {
        best = { addQty, have: toward, need: cycle, summary };
      }
    }
  }

  if (best) return best;

  // Before any leftover exists (nothing allocated yet and not enough for a set)
  for (const offer of offers) {
    const recipe = offerRecipe(offer);
    if (recipe.type !== "bundle") continue;
    const view = resolveBundleView(offer);
    if (!view?.bundleQty) continue;
    const ids = new Set(
      (view.items.length ? view.items.map((item) => item.product_id) : offer.product_ids).filter(Boolean),
    );
    const have = items
      .filter((item) => (ids.size ? ids.has(item.productId) : matchesOffer(offer, item)))
      .reduce((sum, item) => sum + item.quantity, 0);
    if (have === 0 || have % view.bundleQty === 0) continue;
    const toward = have % view.bundleQty;
    const addQty = view.bundleQty - toward;
    if (!best || addQty < best.addQty) {
      best = { addQty, have: toward, need: view.bundleQty, summary: labelFor(offer) };
    }
  }
  return best;
}

export function applyCartOffers<T extends CartPricingItem>(items: T[], offers: Offer[]): PricedCart<T> {
  const originalTotal = money(items.reduce((sum, item) => sum + item.price * item.quantity, 0));
  const empty: PricedCart<T> = {
    lines: items.map((item) => ({
      item,
      originalSubtotal: money(item.price * item.quantity),
      subtotal: money(item.price * item.quantity),
      freeQty: 0,
      offerName: null,
    })),
    originalTotal,
    total: originalTotal,
    savings: 0,
    offerNote: null,
    appliedNames: [],
    appliedSavings: [],
    nextDeal: null,
  };
  if (!items.length) return empty;

  const running = offers.filter((offer) => isOfferRunning(offer));
  if (!running.length) return empty;

  const units = expandUnits(items);
  const applied: Plan[] = [];

  for (let step = 0; step < 12; step++) {
    let best: Plan | null = null;
    for (const offer of running) {
      for (const plan of plansFor(offer, units)) {
        if (!best || plan.savings > best.savings) best = plan;
      }
    }
    if (!best || best.savings <= 0.001) break;
    best.apply(units);
    applied.push(best);
  }

  const total = money(units.reduce((sum, unit) => sum + unit.charge, 0));
  const bySummary = new Map<string, number>();
  for (const plan of applied) {
    bySummary.set(plan.summary, money((bySummary.get(plan.summary) ?? 0) + plan.savings));
  }
  const appliedSavings = [...bySummary].map(([name, saved]) => ({ name, savings: saved }));
  const savings = money(originalTotal - total);
  const appliedNames = [
    ...new Set([
      ...applied.map((plan) => plan.summary),
      ...items.map((item) => item.giftLabel).filter((label): label is string => Boolean(label)),
    ]),
  ];
  const offerNote =
    savings > 0.001 && appliedNames.length
      ? `${appliedNames.join(" · ")} — مجموع العرض ${formatPrice(total)}`
      : null;

  const lines = items.map((item) => {
    const group = units.filter((unit) => unit.lineId === item.id);
    const subtotal = money(group.reduce((sum, unit) => sum + unit.charge, 0));
    const originalSubtotal = money(item.price * item.quantity);
    const freeQty = group.filter((unit) => unit.free).length;
    const offerName = group.find((unit) => unit.offerName)?.offerName ?? null;
    return { item, originalSubtotal, subtotal, freeQty, offerName };
  });

  return {
    lines,
    originalTotal,
    total,
    savings: Math.max(0, savings),
    offerNote,
    appliedNames,
    appliedSavings,
    nextDeal: nextDealFor(items, running, units),
  };
}

function remainderGifts(qty: number, buyQty: number, getQty: number) {
  if (buyQty <= 0 || getQty <= 0) return 0;
  const leftover = qty % (buyQty + getQty);
  if (leftover < buyQty) return 0;
  return getQty - (leftover - buyQty);
}

function paidQtyOf<T extends CartPricingItem>(items: T[], productId: string) {
  return items
    .filter((item) => !item.isGift && item.productId === productId)
    .reduce((sum, item) => sum + item.quantity, 0);
}

export type BxgyGiftNeed = {
  id: string;
  offerId: string;
  productId: string;
  quantity: number;
  name: string | null;
  label: string;
};

export function bxgyGiftNeeds(items: CartPricingItem[], offers: Offer[]): BxgyGiftNeed[] {
  const paid = items.filter((item) => !item.isGift);
  const needs: BxgyGiftNeed[] = [];

  for (const offer of offers.filter((item) => isOfferRunning(item))) {
    const view = resolveBxgyView(offer);
    if (!view || (view.mode !== "same" && view.mode !== "cross")) continue;
    if (!view.buyItems.length || !view.getItems.length) continue;
    const label = labelFor(offer);

    if (view.mode === "same") {
      if (view.buyQty == null || view.getQty == null) continue;
      const productId = view.buyItems[0]?.product_id || offer.product_ids[0];
      if (!productId) continue;
      const extra = remainderGifts(paidQtyOf(paid, productId), view.buyQty, view.getQty);
      if (extra > 0) {
        needs.push({
          id: `gift:${offer.id}:${productId}`,
          offerId: offer.id,
          productId,
          quantity: extra,
          name: view.getItems[0]?.name ?? null,
          label,
        });
      }
      continue;
    }

    let sets = Infinity;
    for (const line of view.buyItems) {
      const have = paidQtyOf(paid, line.product_id);
      sets = Math.min(sets, Math.floor(have / Math.max(1, line.qty || 1)));
    }
    if (!Number.isFinite(sets) || sets < 1) continue;
    for (const get of view.getItems) {
      const quantity = sets * Math.max(1, get.qty || view.getQty || 1);
      if (quantity < 1) continue;
      needs.push({
        id: `gift:${offer.id}:${get.product_id}`,
        offerId: offer.id,
        productId: get.product_id,
        quantity,
        name: get.name,
        label,
      });
    }
  }
  return needs;
}

export function syncBxgyGiftItems<T extends CartPricingItem>(items: T[], offers: Offer[]): T[] {
  const paid = items.filter((item) => !item.isGift);
  const previousGifts = items.filter((item) => item.isGift);
  const gifts = bxgyGiftNeeds(paid, offers).map((need) => {
    const template = paid.find((item) => item.productId === need.productId);
    const previous = previousGifts.find((item) => item.id === need.id);
    if (template) {
      return {
        ...template,
        id: need.id,
        quantity: need.quantity,
        isGift: true as const,
        giftOfferId: need.offerId,
        giftLabel: need.label,
      };
    }
    if (previous) {
      return {
        ...previous,
        quantity: need.quantity,
        isGift: true as const,
        giftOfferId: need.offerId,
        giftLabel: need.label,
      };
    }
    return {
      id: need.id,
      productId: need.productId,
      slug: need.productId,
      name: need.name || "هدية",
      price: 0,
      listPrice: 0,
      categoryId: null,
      image_url: null,
      quantity: need.quantity,
      isGift: true as const,
      giftOfferId: need.offerId,
      giftLabel: need.label,
    } as T;
  });
  return [...paid, ...gifts];
}

export function bxgyGiftSignature(items: CartPricingItem[]) {
  return items
    .filter((item) => item.isGift)
    .map((item) => `${item.id}:${item.productId}:${item.quantity}`)
    .sort()
    .join("|");
}
