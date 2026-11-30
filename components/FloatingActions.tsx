"use client";

import { usePathname } from "next/navigation";
import { BagIcon, TelegramIcon, WhatsAppIcon } from "./icons";
import { useCart } from "./cart/CartProvider";
import { useI18n } from "./I18nProvider";

type Channels = { whatsapp: string | null; telegram: string | null };

// Floating cart / WhatsApp / Telegram buttons on every page
// The marketplace copy (no channels) steps aside on store pages, where the
// store layout renders its own copy with the store's WhatsApp / Telegram.
export default function FloatingActions({
  channels = { whatsapp: null, telegram: null },
  marketplace = false,
}: {
  channels?: Channels;
  marketplace?: boolean;
}) {
  const { count, openCart, isOpen } = useCart();
  const { t } = useI18n();
  const pathname = usePathname();
  if (isOpen) return null;
  if (marketplace && pathname.startsWith("/store/")) return null;

  return (
    <div className="fab">
      {channels.telegram && (
        <a
          href={`https://t.me/${channels.telegram}`}
          target="_blank"
          rel="noopener noreferrer"
          className="fab__btn fab__btn--telegram"
          aria-label={t("fab.telegram")}
          title={t("common.telegram")}
        >
          <TelegramIcon size={24} />
        </a>
      )}
      {channels.whatsapp && (
        <a
          href={`https://wa.me/${channels.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="fab__btn fab__btn--whatsapp"
          aria-label={t("fab.whatsapp")}
          title={t("common.whatsapp")}
        >
          <WhatsAppIcon size={26} />
        </a>
      )}
      <button
        type="button"
        className="fab__btn fab__btn--cart"
        onClick={openCart}
        aria-label={t("cart.label", { n: count })}
        title={t("cart.short")}
      >
        <BagIcon size={24} />
        {count > 0 && <span className="fab__count">{count}</span>}
      </button>
    </div>
  );
}
