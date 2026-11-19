"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getProduct, type Offer } from "@/lib/api";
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
  isGift?: boolean;
  giftOfferId?: string;
  giftLabel?: string;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  originalTotal: number;
  total: number;
  savings: number;
  offerNote: string | null;
  appliedNames: string[];
  nextDeal: PricedCart<CartItem>["nextDeal"];
  lines: PricedCart<CartItem>["lines"];
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clear: () => void;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};

const STORAGE_KEY = "cart";

const CartContext = createContext<CartContextValue | null>(null);

function productIdFromLineId(id: string) {
  const colon = id.indexOf(":");
  return colon === -1 ? id : id.slice(0, colon);
}

function normalizeItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<CartItem> & { id?: string };
  if (!item.id || !item.name) return null;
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

export default function CartProvider({
  children,
  offers = [],
}: {
  children: React.ReactNode;
  offers?: Offer[];
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setItems(readStorage());
    setLoaded(true);
  }, []);

  useEffect(() => {
    const next = syncBxgyGiftItems(items, offers);
    if (bxgyGiftSignature(items) !== bxgyGiftSignature(next)) {
      setItems(next);
    }
  }, [items, offers]);

  useEffect(() => {
    const stubs = items.filter((item) => item.isGift && item.price <= 0);
    if (!stubs.length) return;
    let cancelled = false;
    Promise.all(
      stubs.map(async (stub) => ({ stub, product: await getProduct(stub.productId) })),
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
      return syncBxgyGiftItems(nextPaid, offers);
    });
  }, [offers]);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setItems((prev) => {
      const target = prev.find((line) => line.id === id);
      if (target?.isGift) return prev;
      const nextPaid = prev
        .filter((line) => !line.isGift)
        .map((line) => (line.id === id ? { ...line, quantity: Math.max(1, Math.floor(quantity)) } : line));
      return syncBxgyGiftItems(nextPaid, offers);
    });
  }, [offers]);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const nextPaid = prev.filter((line) => !line.isGift && line.id !== id);
      return syncBxgyGiftItems(nextPaid, offers);
    });
  }, [offers]);

  const clear = useCallback(() => setItems([]), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const priced = useMemo(() => applyCartOffers(items, offers), [items, offers]);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        count,
        originalTotal: priced.originalTotal,
        total: priced.total,
        savings: priced.savings,
        offerNote: priced.offerNote,
        appliedNames: priced.appliedNames,
        nextDeal: priced.nextDeal,
        lines: priced.lines,
        addItem,
        setQuantity,
        removeItem,
        clear,
        isOpen,
        openCart,
        closeCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
