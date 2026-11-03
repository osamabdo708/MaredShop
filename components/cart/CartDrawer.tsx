"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import SafeImage from "@/components/SafeImage";
import { BagIcon, TelegramIcon, TrashIcon, WhatsAppIcon } from "@/components/icons";
import { useCart, type CartItem } from "./CartProvider";
import { siteUrl } from "@/lib/site";
import { useI18n } from "@/components/I18nProvider";

type Channels = { whatsapp: string | null; telegram: string | null };

// One order message listing every item in the cart
function buildOrderMessage(items: CartItem[], total: number) {
  const lines = items.map(
    (item, i) =>
      `${i + 1}. ${item.name}\n` +
      `   الكمية: ${item.quantity} × ${formatPrice(item.price)} = ${formatPrice(item.price * item.quantity)}\n` +
      `   ${siteUrl(`/product/${item.slug}`)}`,
  );
  return [
    "مرحباً، أرغب بطلب المنتجات التالية:",
    "",
    ...lines,
    "",
    `عدد القطع: ${items.reduce((sum, i) => sum + i.quantity, 0)}`,
    `المجموع: ${formatPrice(total)}`,
  ].join("\n");
}

export default function CartDrawer({ channels }: { channels: Channels }) {
  const { items, count, total, setQuantity, removeItem, clear, isOpen, closeCart } = useCart();
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  // Escape closes; the page behind doesn't scroll while open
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
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 6000);
    return () => clearTimeout(t);
  }, [copied]);

  const message = items.length ? buildOrderMessage(items, total) : "";

  // Telegram links can't carry text, so the order is copied for pasting
  async function copyForTelegram() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      // Clipboard blocked — the chat still opens
    }
  }

  return (
    <div className={`cart-drawer${isOpen ? " cart-drawer--open" : ""}`} aria-hidden={!isOpen}>
      <div className="cart-drawer__backdrop" onClick={closeCart} />

      <aside
        className="cart-drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-label={t("cart.title")}
        inert={!isOpen}
      >
        <div className="cart-drawer__head">
          <h2 className="cart-drawer__title">
            {t("cart.title")}
            {count > 0 && <span className="cart-drawer__count">({count})</span>}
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

        {items.length === 0 ? (
          <div className="cart-drawer__empty">
            <BagIcon size={48} />
            <p>{t("cart.empty")}</p>
            <Link href="/shop" className="btn btn--primary" onClick={closeCart}>
              {t("common.shopNow")}
            </Link>
          </div>
        ) : (
          <>
            <ul className="cart-drawer__list">
              {items.map((item) => (
                <li key={item.id} className="cart-line">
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
                    <span className="cart-line__price">{formatPrice(item.price)}</span>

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
                  </div>

                  <span className="cart-line__subtotal">{formatPrice(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="cart-drawer__foot">
              <div className="cart-drawer__total">
                <span>{t("cart.total")}</span>
                <strong>{formatPrice(total)}</strong>
              </div>

              {channels.whatsapp || channels.telegram ? (
                <div className="cart-drawer__send">
                  {channels.whatsapp && (
                    <a
                      href={`https://wa.me/${channels.whatsapp}?text=${encodeURIComponent(message)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="buy-btn buy-btn--whatsapp"
                    >
                      <WhatsAppIcon size={18} />
                      {t("cart.sendWhatsapp")}
                    </a>
                  )}
                  {channels.telegram && (
                    <a
                      href={`https://t.me/${channels.telegram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="buy-btn buy-btn--telegram"
                      onClick={copyForTelegram}
                    >
                      <TelegramIcon size={18} />
                      {t("cart.sendTelegram")}
                    </a>
                  )}
                </div>
              ) : (
                <p className="cart-drawer__note">{t("cart.noChannels")}</p>
              )}

              {copied && (
                <p className="cart-drawer__note" role="status">
                  {t("cart.copied")}
                </p>
              )}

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
