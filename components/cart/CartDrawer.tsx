"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getCheckout,
  getShippingMethods,
  type CheckoutData,
  type CreatedOrder,
} from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { nextTier } from "@/lib/wholesale";
import SafeImage from "@/components/SafeImage";
import { BagIcon, ChevronIcon, ShieldCheckIcon, StoreIcon, TrashIcon } from "@/components/icons";
import { productPath, storePath } from "@/lib/paths";
import { useCart, type CartGroup } from "./CartProvider";
import CheckoutForm from "./CheckoutForm";
import { useI18n } from "@/components/I18nProvider";

const OFFER_ICON = "https://cdn-icons-png.flaticon.com/512/3258/3258504.png";

type Step = "cart" | "checkout" | "success";

function OfferChip({ label, gift = false }: { label: string; gift?: boolean }) {
  return (
    <span className={`cart-offer-chip${gift ? " cart-offer-chip--gift" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={OFFER_ICON} alt="" width={18} height={18} />
      {label}
    </span>
  );
}

async function loadCheckout(storeSlug: string): Promise<CheckoutData> {
  const data = await getCheckout(storeSlug);
  const checkout: CheckoutData = {
    ...data,
    shipping_methods: data.shipping_methods ?? [],
    payment_methods: data.payment_methods ?? [],
  };
  if (checkout.shipping_methods.length) return checkout;
  try {
    const extra = await getShippingMethods(storeSlug);
    return { ...checkout, shipping_methods: extra.items ?? [] };
  } catch {
    return checkout;
  }
}

export default function CartDrawer() {
  const { items, groups, count, total, savings, setQuantity, removeItem, clear, clearStore, isOpen, closeCart } =
    useCart();
  const { t, locale } = useI18n();
  const [step, setStep] = useState<Step>("cart");
  // The store being checked out (orders are placed with one store at a time)
  const [checkoutSlug, setCheckoutSlug] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutData | null>(null);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState(false);
  const [order, setOrder] = useState<CreatedOrder | null>(null);
  const [orderStore, setOrderStore] = useState<string | null>(null);

  const group = groups.find((g) => g.store.slug === checkoutSlug) ?? null;

  useEffect(() => {
    if (!isOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeCart();
    }
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [isOpen, closeCart]);

  useEffect(() => {
    if (!isOpen) {
      setStep("cart");
      setOrder(null);
      setCheckoutError(false);
    }
  }, [isOpen]);

  // The store's lines were all removed while on its checkout
  useEffect(() => {
    if (step === "checkout" && !group && !order) setStep("cart");
  }, [step, group, order]);

  function fetchCheckout(slug: string) {
    setCheckout(null);
    setCheckoutError(false);
    setLoadingCheckout(true);
    let cancelled = false;
    loadCheckout(slug)
      .then((data) => {
        if (!cancelled) setCheckout(data);
      })
      .catch(() => {
        if (!cancelled) setCheckoutError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingCheckout(false);
      });
    return () => {
      cancelled = true;
    };
  }

  useEffect(() => {
    if (step !== "checkout" || !checkoutSlug) return;
    return fetchCheckout(checkoutSlug);
  }, [step, checkoutSlug]);

  function startCheckout(slug: string) {
    setCheckoutSlug(slug);
    setStep("checkout");
  }

  function onOrderSuccess(created: CreatedOrder) {
    setOrder(created);
    setOrderStore(group?.store.name ?? null);
    setStep("success");
    if (checkoutSlug) clearStore(checkoutSlug);
    if (created.payment_url) {
      window.location.assign(created.payment_url);
    }
  }

  const title =
    step === "checkout" ? t("checkout.title") : step === "success" ? t("checkout.successTitle") : t("cart.title");
  const stillInCart = items.filter((i) => !i.isGift).length;

  return (
    <div className={`cart-drawer${isOpen ? " cart-drawer--open" : ""}`} aria-hidden={!isOpen}>
      <div className="cart-drawer__backdrop" onClick={closeCart} />

      <aside
        className="cart-drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        inert={!isOpen}
      >
        <div className="cart-drawer__head">
          <h2 className="cart-drawer__title">
            {title}
            {step === "cart" && count > 0 && <span className="cart-drawer__count">({count})</span>}
          </h2>
          <button
            type="button"
            className="modal__close cart-drawer__close"
            onClick={closeCart}
            aria-label={t("common.close")}
          >
            ×
          </button>
        </div>

        {step === "success" && order ? (
          <div className="checkout-success">
            <ShieldCheckIcon size={48} />
            <h2>{t("checkout.successTitle")}</h2>
            {orderStore && <p className="checkout-success__store">{t("cart.orderFrom", { store: orderStore })}</p>}
            {order.order_number && (
              <p className="checkout-success__number">
                {t("checkout.successNumber", { n: order.order_number })}
              </p>
            )}
            <p>
              {order.payment_url ? t("checkout.redirecting") : t("checkout.successBody")}
            </p>
            {!order.payment_url &&
              (stillInCart > 0 ? (
                <button type="button" className="btn btn--primary" onClick={() => setStep("cart")}>
                  {t("cart.backToOtherStores")}
                </button>
              ) : (
                <Link href="/shop" className="btn btn--primary" onClick={closeCart}>
                  {t("checkout.continue")}
                </Link>
              ))}
          </div>
        ) : items.length === 0 ? (
          <div className="cart-drawer__empty">
            <BagIcon size={48} />
            <p>{t("cart.empty")}</p>
            <Link href="/shop" className="btn btn--primary" onClick={closeCart}>
              {t("common.shopNow")}
            </Link>
          </div>
        ) : step === "checkout" && group ? (
          <div className="cart-drawer__checkout">
            <button type="button" className="cart-btn cart-drawer__back" onClick={() => setStep("cart")}>
              <ChevronIcon size={18} direction={locale === "en" ? "left" : "right"} />
              {t("checkout.back")}
            </button>
            <StoreChip group={group} onNavigate={closeCart} />
            {loadingCheckout && !checkout ? (
              <p className="cart-drawer__note">{t("common.loading")}</p>
            ) : checkoutError || !checkout ? (
              <div className="checkout-retry">
                <p className="cart-drawer__note">{t("checkout.loadError")}</p>
                <button
                  type="button"
                  className="btn btn--outline checkout-submit"
                  onClick={() => fetchCheckout(group.store.slug)}
                >
                  {t("common.retry")}
                </button>
              </div>
            ) : (
              <CheckoutForm
                key={group.store.slug}
                storeSlug={group.store.slug}
                items={group.items}
                subtotal={group.total}
                originalSubtotal={group.total + group.totalSavings}
                savings={group.totalSavings}
                offerNote={group.offerNote}
                checkout={checkout}
                onSuccess={onOrderSuccess}
              />
            )}
          </div>
        ) : (
          <>
            <div className="cart-drawer__list">
              {groups.length > 1 && <p className="cart-multi-note">{t("cart.multiStoreNote", { n: groups.length })}</p>}
              {groups.map((g) => (
                <section key={g.store.slug} className="cart-store">
                  <StoreChip group={g} onNavigate={closeCart} />
                  <ul className="cart-store__lines">
                    {g.lines.map(({ item, originalSubtotal, subtotal, freeQty, offerName }) => {
                      const discounted = subtotal < originalSubtotal - 0.001;
                      const gift = Boolean(item.isGift);
                      const href = productPath(item.storeSlug, item.slug);
                      return (
                        <li key={item.id} className={`cart-line${gift ? " cart-line--gift" : ""}`}>
                          <Link href={href} className="cart-line__media" onClick={closeCart}>
                            {item.image_url ? (
                              <SafeImage src={item.image_url} alt={item.name} fill sizes="72px" className="cart-line__img" />
                            ) : (
                              <span className="safe-img__fallback" aria-hidden />
                            )}
                          </Link>

                          <div className="cart-line__info">
                            <Link href={href} className="cart-line__name" dir="auto" onClick={closeCart}>
                              {item.name}
                            </Link>
                            {(gift || offerName) && (
                              <OfferChip label={gift ? t("cart.gift") : offerName!} gift={gift} />
                            )}
                            {!gift && item.wholesaleQty && (
                              <span className="cart-wholesale">{t("wholesale.applied", { n: item.wholesaleQty })}</span>
                            )}
                            {!gift && (() => {
                              const next = item.wholesaleTiers?.length ? nextTier(item.wholesaleTiers, item.quantity) : null;
                              return next && next.unit_price < item.price ? (
                                <span className="cart-wholesale-hint">
                                  {t("wholesale.addMore", { n: next.qty - item.quantity, price: formatPrice(next.unit_price) })}
                                </span>
                              ) : null;
                            })()}
                            <span className="cart-line__price">
                              {discounted && <del>{formatPrice(item.price)}</del>}
                              {gift ? t("cart.giftPrice") : formatPrice(item.quantity ? subtotal / item.quantity : item.price)}
                              {!gift && freeQty > 0 && (
                                <span className="cart-line__free">{t("cart.freeQty", { n: freeQty })}</span>
                              )}
                            </span>

                            {!gift && (
                              <div className="cart-line__row">
                                <div className="qty qty--sm">
                                  <button
                                    type="button"
                                    onClick={() => setQuantity(item.id, item.quantity + 1)}
                                    aria-label={t("common.increase")}
                                  >
                                    +
                                  </button>
                                  <span className="qty__value">{item.quantity}</span>
                                  <button
                                    type="button"
                                    onClick={() => setQuantity(item.id, item.quantity - 1)}
                                    disabled={item.quantity <= 1}
                                    aria-label={t("common.decrease")}
                                  >
                                    −
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  className="cart-line__remove"
                                  onClick={() => removeItem(item.id)}
                                  aria-label={t("common.delete")}
                                  title={t("common.delete")}
                                >
                                  <TrashIcon size={18} />
                                </button>
                              </div>
                            )}
                          </div>

                          <span className="cart-line__subtotal">
                            {gift ? (
                              <>
                                <del>{formatPrice(originalSubtotal)}</del>
                                {t("cart.giftPrice")}
                              </>
                            ) : (
                              <>
                                {discounted && <del>{formatPrice(originalSubtotal)}</del>}
                                {formatPrice(subtotal)}
                              </>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="cart-store__foot">
                    {g.nextDeal && (
                      <p className="cart-deal-hint">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={OFFER_ICON} alt="" width={20} height={20} />
                        <span>
                          {t("cart.addMore", { n: g.nextDeal.addQty, have: g.nextDeal.have, need: g.nextDeal.need })}
                          <strong> {g.nextDeal.summary}</strong>
                        </span>
                      </p>
                    )}
                    {g.appliedNames.length > 0 && (
                      <ul className="cart-applied">
                        {g.appliedNames.map((name) => {
                          const saved = g.appliedSavings.find((a) => a.name === name)?.savings ?? 0;
                          return (
                            <li key={name} className="cart-applied__row">
                              <OfferChip label={name} />
                              {saved > 0 && <span className="cart-applied__saved">−{formatPrice(saved)}</span>}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <div className="cart-store__total">
                      <span>{t("cart.storeSubtotal")}</span>
                      <span>
                        {g.totalSavings > 0 && <del>{formatPrice(g.total + g.totalSavings)}</del>}
                        <strong>{formatPrice(g.total)}</strong>
                      </span>
                    </div>
                    {g.totalSavings > 0 && groups.length > 1 && (
                      <p className="cart-store__saved">{t("cart.savings", { amount: formatPrice(g.totalSavings) })}</p>
                    )}
                    <button
                      type="button"
                      className="btn btn--primary checkout-submit"
                      onClick={() => startCheckout(g.store.slug)}
                    >
                      <BagIcon size={20} />
                      {groups.length > 1 ? t("cart.checkoutStore", { store: g.store.name }) : t("checkout.title")}
                    </button>
                  </div>
                </section>
              ))}
            </div>

            <div className="cart-drawer__foot">
              <div className="cart-drawer__total">
                <span>{groups.length > 1 ? t("cart.grandTotal") : t("cart.total")}</span>
                <strong>{formatPrice(total)}</strong>
              </div>
              {savings > 0 && (
                <div className="cart-drawer__savings">
                  <span>{t("cart.beforeSavings")}</span>
                  <del>{formatPrice(total + savings)}</del>
                </div>
              )}
              {savings > 0 && (
                <p className="cart-drawer__saved">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={OFFER_ICON} alt="" width={18} height={18} />
                  {t("cart.savings", { amount: formatPrice(savings) })}
                </p>
              )}
              <button type="button" className="cart-btn cart-btn--danger cart-drawer__clear" onClick={clear}>
                <TrashIcon size={18} />
                {t("cart.clear")}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function StoreChip({ group, onNavigate }: { group: CartGroup; onNavigate: () => void }) {
  const { t } = useI18n();
  return (
    <Link href={storePath(group.store.slug)} className="cart-store__head" onClick={onNavigate}>
      <span className="cart-store__logo">
        {group.store.logo_url ? (
          <SafeImage src={group.store.logo_url} alt="" width={36} height={36} className="cart-store__img" />
        ) : (
          <StoreIcon size={18} />
        )}
      </span>
      <span className="cart-store__name">{group.store.name}</span>
      <span className="cart-store__count">{t("common.products", { n: group.count })}</span>
    </Link>
  );
}
