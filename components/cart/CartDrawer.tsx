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
import SafeImage from "@/components/SafeImage";
import { BagIcon, ShieldCheckIcon, TrashIcon } from "@/components/icons";
import { useCart } from "./CartProvider";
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

async function loadCheckout(): Promise<CheckoutData> {
  const data = await getCheckout();
  const checkout: CheckoutData = {
    ...data,
    shipping_methods: data.shipping_methods ?? [],
    payment_methods: data.payment_methods ?? [],
  };
  if (checkout.shipping_methods.length) return checkout;
  try {
    const extra = await getShippingMethods();
    return { ...checkout, shipping_methods: extra.items ?? [] };
  } catch {
    return checkout;
  }
}

export default function CartDrawer() {
  const {
    items,
    count,
    total,
    originalTotal,
    savings,
    offerNote,
    appliedNames,
    nextDeal,
    lines,
    setQuantity,
    removeItem,
    clear,
    isOpen,
    closeCart,
  } = useCart();
  const { t } = useI18n();
  const [step, setStep] = useState<Step>("cart");
  const [checkout, setCheckout] = useState<CheckoutData | null>(null);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState(false);
  const [order, setOrder] = useState<CreatedOrder | null>(null);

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
      setStep((current) => (current === "success" ? "cart" : current === "checkout" ? "cart" : current));
      setOrder(null);
      setCheckoutError(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (items.length === 0 && step === "checkout" && !order) setStep("cart");
  }, [items.length, step, order]);

  useEffect(() => {
    if (!isOpen || items.length === 0) return;
    let cancelled = false;
    setLoadingCheckout(true);
    setCheckoutError(false);
    loadCheckout()
      .then((data) => {
        if (!cancelled) setCheckout(data);
      })
      .catch(() => {
        if (!cancelled) {
          setCheckout(null);
          setCheckoutError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCheckout(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, items.length]);

  function onOrderSuccess(created: CreatedOrder) {
    setOrder(created);
    setStep("success");
    clear();
    if (created.payment_url) {
      window.location.assign(created.payment_url);
    }
  }

  const title =
    step === "checkout" ? t("checkout.title") : step === "success" ? t("checkout.successTitle") : t("cart.title");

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
            {order.order_number && (
              <p className="checkout-success__number">
                {t("checkout.successNumber", { n: order.order_number })}
              </p>
            )}
            <p>
              {order.payment_url ? t("checkout.redirecting") : t("checkout.successBody")}
            </p>
            {!order.payment_url && (
              <Link href="/shop" className="btn btn--primary" onClick={closeCart}>
                {t("checkout.continue")}
              </Link>
            )}
          </div>
        ) : items.length === 0 ? (
          <div className="cart-drawer__empty">
            <BagIcon size={48} />
            <p>{t("cart.empty")}</p>
            <Link href="/shop" className="btn btn--primary" onClick={closeCart}>
              {t("common.shopNow")}
            </Link>
          </div>
        ) : step === "checkout" ? (
          <div className="cart-drawer__checkout">
            <button type="button" className="cart-drawer__back" onClick={() => setStep("cart")}>
              {t("checkout.back")}
            </button>
            {loadingCheckout && !checkout ? (
              <p className="cart-drawer__note">{t("common.loading")}</p>
            ) : checkoutError || !checkout ? (
              <div className="checkout-retry">
                <p className="cart-drawer__note">{t("checkout.loadError")}</p>
                <button
                  type="button"
                  className="btn btn--outline checkout-submit"
                  onClick={() => {
                    setCheckoutError(false);
                    setCheckout(null);
                    setLoadingCheckout(true);
                    loadCheckout()
                      .then(setCheckout)
                      .catch(() => setCheckoutError(true))
                      .finally(() => setLoadingCheckout(false));
                  }}
                >
                  {t("common.retry")}
                </button>
              </div>
            ) : (
              <CheckoutForm
                items={items}
                subtotal={total}
                originalSubtotal={originalTotal}
                savings={savings}
                offerNote={offerNote}
                checkout={checkout}
                onSuccess={onOrderSuccess}
              />
            )}
          </div>
        ) : (
          <>
            <ul className="cart-drawer__list">
              {lines.map(({ item, originalSubtotal, subtotal, freeQty, offerName }) => {
                const discounted = subtotal < originalSubtotal - 0.001;
                const gift = Boolean(item.isGift);
                return (
                  <li key={item.id} className={`cart-line${gift ? " cart-line--gift" : ""}`}>
                    <Link href={`/product/${item.slug}`} className="cart-line__media" onClick={closeCart}>
                      {item.image_url ? (
                        <SafeImage src={item.image_url} alt={item.name} fill sizes="72px" className="cart-line__img" />
                      ) : (
                        <span className="safe-img__fallback" aria-hidden />
                      )}
                    </Link>

                    <div className="cart-line__info">
                      <Link
                        href={`/product/${item.slug}`}
                        className="cart-line__name"
                        dir="auto"
                        onClick={closeCart}
                      >
                        {item.name}
                      </Link>
                      {(gift || offerName) && (
                        <OfferChip label={gift ? t("cart.gift") : offerName!} gift={gift} />
                      )}
                      <span className="cart-line__price">
                        {discounted && <del>{formatPrice(item.price)}</del>}
                        {gift ? t("cart.giftPrice") : formatPrice(item.quantity ? subtotal / item.quantity : item.price)}
                        {!gift && freeQty > 0 && (
                          <span className="cart-line__free">
                            {t("cart.freeQty", { n: freeQty })}
                          </span>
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

            <div className="cart-drawer__foot">
              {nextDeal && (
                <p className="cart-deal-hint">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={OFFER_ICON} alt="" width={20} height={20} />
                  <span>
                    {t("cart.addMore", { n: nextDeal.addQty, have: nextDeal.have, need: nextDeal.need })}
                    <strong> {nextDeal.summary}</strong>
                  </span>
                </p>
              )}
              {savings > 0 && (
                <div className="cart-drawer__savings">
                  <span>{t("cart.beforeOffer")}</span>
                  <del>{formatPrice(originalTotal)}</del>
                </div>
              )}
              {appliedNames.length > 0 && (
                <ul className="cart-applied">
                  {appliedNames.map((name) => (
                    <li key={name}>
                      <OfferChip label={name} />
                    </li>
                  ))}
                </ul>
              )}
              <div className="cart-drawer__total">
                <span>{savings > 0 ? t("cart.totalAfterOffer") : t("cart.total")}</span>
                <strong>{formatPrice(total)}</strong>
              </div>
              {savings > 0 && (
                <p className="cart-drawer__saved">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={OFFER_ICON} alt="" width={18} height={18} />
                  {t("cart.savings", { amount: formatPrice(savings) })}
                </p>
              )}

              <button
                type="button"
                className="btn btn--primary checkout-submit"
                onClick={() => setStep("checkout")}
                disabled={loadingCheckout && !checkout}
              >
                <BagIcon size={20} />
                {loadingCheckout && !checkout ? t("common.loading") : t("checkout.title")}
              </button>

              {checkoutError && <p className="cart-drawer__note">{t("checkout.loadError")}</p>}

              <button type="button" className="cart-drawer__clear" onClick={clear}>
                {t("cart.clear")}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
