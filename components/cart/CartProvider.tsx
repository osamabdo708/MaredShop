"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getOffers, getProduct, type Offer, type StoreRef, type WholesaleTier } from "@/lib/api";
import { wholesaleUnitPrice } from "@/lib/wholesale";
import { isOfferRunning } from "@/lib/offers";
import {
  applyCartOffers,
  bxgyGiftSignature,
  syncBxgyGiftItems,
  type PricedCart,
} from "@/lib/cart-offers";

export type CartItem = {
  id: string;
  productId: string;
  slug: string;
  name: string;
  price: number;
  listPrice?: number;
  categoryId?: string | null;
  image_url: string | null;
  quantity: number;
  selected_variants?: Record<string, string>;
  /** The vendor store the product is ordered from */
  storeSlug: string;
  storeName: string;
  storeLogo: string | null;
  /** Built-in wholesale breaks for this product/variant */
  wholesaleTiers?: WholesaleTier[];
  /** Set while pricing: the break applied to this line (not saved) */
  wholesaleQty?: number;
  isGift?: boolean;
  giftOfferId?: string;
  giftLabel?: string;
};

/** One store's part of the cart; each store is checked out on its own */
export type CartGroup = {
  store: StoreRef;
  items: CartItem[];
  count: number;
  /** Saved by product discounts (list price − sale price) */
  discountSavings: number;
  /** Offer savings + product discounts */
  totalSavings: number;
} & PricedCart<CartItem>;

type CartContextValue = {
  items: CartItem[];
  groups: CartGroup[];
  count: number;
  originalTotal: number;
  total: number;
  /** Offer savings + product discounts, all stores */
  savings: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clear: () => void;
  clearStore: (storeSlug: string) => void;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};

// New key: carts saved by the single-store site have no store on their lines
const STORAGE_KEY = "mared-cart";

const CartContext = createContext<CartContextValue | null>(null);

function productIdFromLineId(id: string) {
  const colon = id.indexOf(":");
  return colon === -1 ? id : id.slice(0, colon);
}

function normalizeItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<CartItem> & { id?: string };
  if (!item.id || !item.name || !item.storeSlug) return null;
  const selected =
    item.selected_variants && typeof item.selected_variants === "object"
      ? item.selected_variants
      : undefined;
  const price = Number(item.price) || 0;
  const listPrice = Number(item.listPrice);
  return {
    id: item.id,
    productId: item.productId || productIdFromLineId(item.id),
    slug: item.slug || item.productId || productIdFromLineId(item.id),
    name: item.name,
    price,
    listPrice: listPrice > 0 ? listPrice : price,
    categoryId: item.categoryId ?? null,
    image_url: item.image_url ?? null,
    quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
    selected_variants: selected && Object.keys(selected).length ? selected : undefined,
    storeSlug: item.storeSlug,
    storeName: item.storeName || item.storeSlug,
    storeLogo: item.storeLogo ?? null,
    wholesaleTiers: Array.isArray(item.wholesaleTiers)
      ? item.wholesaleTiers.filter((t) => Number(t?.qty) > 0 && Number(t?.unit_price) > 0)
      : undefined,
    isGift: Boolean(item.isGift),
    giftOfferId: item.giftOfferId,
    giftLabel: item.giftLabel,
  };
}

function readStorage(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeItem)
      .filter((item): item is CartItem => item != null)
      .filter((item) => !item.isGift);
  } catch {
    return [];
  }
}

/** Store slugs in the order they were first added */
function storeOrder(items: CartItem[]) {
  return [...new Set(items.map((i) => i.storeSlug))];
}

// Free "buy X get Y" lines, worked out per store with that store's offers
function syncGifts(items: CartItem[], offersByStore: Record<string, Offer[]>) {
  const paid = items.filter((item) => !item.isGift);
  const previousGifts = items.filter((item) => item.isGift);
  return storeOrder(paid).flatMap((slug) => {
    const own = paid.filter((i) => i.storeSlug === slug);
    const ref = own[0];
    const synced = syncBxgyGiftItems(
      [...own, ...previousGifts.filter((g) => g.storeSlug === slug)],
      offersByStore[slug] ?? [],
    );
    // Gift stubs built from an offer have no store yet
    return synced.map((line) =>
      line.isGift && !line.storeSlug
        ? { ...line, storeSlug: slug, storeName: ref.storeName, storeLogo: ref.storeLogo }
        : line,
    );
  });
}

export default function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  // Running offers of each store in the cart, loaded on demand
  const [offersByStore, setOffersByStore] = useState<Record<string, Offer[]>>({});
  const requested = useRef(new Set<string>());

  useEffect(() => {
    setItems(readStorage());
    setLoaded(true);
  }, []);

  const slugs = useMemo(() => storeOrder(items), [items]);

  useEffect(() => {
    for (const slug of slugs) {
      if (requested.current.has(slug)) continue;
      requested.current.add(slug);
      getOffers(slug)
        .then(({ items: offers }) => {
          setOffersByStore((prev) => ({ ...prev, [slug]: offers.filter((o) => isOfferRunning(o)) }));
        })
        .catch(() => {
          // No offers for this store — prices stay as listed. Try again next time.
          requested.current.delete(slug);
        });
    }
  }, [slugs]);

  useEffect(() => {
    const next = syncGifts(items, offersByStore);
    if (bxgyGiftSignature(items) !== bxgyGiftSignature(next)) {
      setItems(next);
    }
  }, [items, offersByStore]);

  // Fill in gift lines that only know the product id
  useEffect(() => {
    const stubs = items.filter((item) => item.isGift && item.price <= 0);
    if (!stubs.length) return;
    let cancelled = false;
    Promise.all(
      stubs.map(async (stub) => ({ stub, product: await getProduct(stub.storeSlug, stub.productId) })),
    )
      .then((rows) => {
        if (cancelled) return;
        setItems((prev) =>
          prev.map((item) => {
            const row = rows.find((entry) => entry.stub.id === item.id);
            const product = row?.product;
            if (!product) return item;
            const price =
              product.sale_price != null && product.sale_price < product.price
                ? product.sale_price
                : product.price;
            return {
              ...item,
              slug: product.slug,
              name: product.name,
              price,
              listPrice: product.price,
              image_url: product.image_url,
              categoryId: product.category?.id ?? null,
            };
          }),
        );
      })
      .catch(() => {
        // Gift line stays with the offer name until the product can be loaded
      });
    return () => {
      cancelled = true;
    };
  }, [items]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.filter((item) => !item.isGift)));
    } catch {
      // Storage unavailable (private mode etc.) — cart stays in memory
    }
  }, [items, loaded]);

  const offersRef = useRef(offersByStore);
  offersRef.current = offersByStore;

  const addItem = useCallback<CartContextValue["addItem"]>((item, quantity = 1) => {
    if (item.isGift) return;
    setItems((prev) => {
      const paid = prev.filter((line) => !line.isGift);
      const existing = paid.find((line) => line.id === item.id);
      const nextPaid = existing
        ? paid.map((line) =>
            line.id === item.id ? { ...line, ...item, quantity: line.quantity + quantity } : line,
          )
        : [...paid, { ...item, quantity }];
      return syncGifts(nextPaid, offersRef.current);
    });
    // Show the cart right away so the shopper sees what was added
    setIsOpen(true);
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setItems((prev) => {
      const target = prev.find((line) => line.id === id);
      if (target?.isGift) return prev;
      const nextPaid = prev
        .filter((line) => !line.isGift)
        .map((line) => (line.id === id ? { ...line, quantity: Math.max(1, Math.floor(quantity)) } : line));
      return syncGifts(nextPaid, offersRef.current);
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const nextPaid = prev.filter((line) => !line.isGift && line.id !== id);
      return syncGifts(nextPaid, offersRef.current);
    });
  }, []);

  const clear = useCallback(() => setItems([]), []);
  const clearStore = useCallback(
    (storeSlug: string) => setItems((prev) => prev.filter((line) => line.storeSlug !== storeSlug)),
    [],
  );
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const groups = useMemo<CartGroup[]>(
    () =>
      slugs.map((slug) => {
        // Wholesale: the unit price drops once the line reaches a quantity break
        const own = items
          .filter((i) => i.storeSlug === slug)
          .map((i) => {
            if (i.isGift || !i.wholesaleTiers?.length) return i;
            const { price, tier } = wholesaleUnitPrice(i.wholesaleTiers, i.quantity, i.price);
            return tier ? { ...i, price, wholesaleQty: tier.qty } : i;
          });
        const first = own[0];
        const priced = applyCartOffers(own, offersByStore[slug] ?? []);
        const discountSavings = Math.max(
          0,
          Math.round(
            own
              .filter((i) => !i.isGift)
              .reduce((sum, i) => sum + Math.max(0, (i.listPrice ?? i.price) - i.price) * i.quantity, 0) * 100,
          ) / 100,
        );
        return {
          store: { slug, name: first.storeName, logo_url: first.storeLogo },
          items: own,
          count: own.reduce((sum, i) => sum + i.quantity, 0),
          ...priced,
          discountSavings,
          totalSavings: Math.round((priced.savings + discountSavings) * 100) / 100,
        };
      }),
    [slugs, items, offersByStore],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      groups,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      originalTotal: groups.reduce((sum, g) => sum + g.originalTotal, 0),
      total: groups.reduce((sum, g) => sum + g.total, 0),
      savings: Math.round(groups.reduce((sum, g) => sum + g.totalSavings, 0) * 100) / 100,
      addItem,
      setQuantity,
      removeItem,
      clear,
      clearStore,
      isOpen,
      openCart,
      closeCart,
    }),
    [items, groups, addItem, setQuantity, removeItem, clear, clearStore, isOpen, openCart, closeCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
