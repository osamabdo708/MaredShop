"use client";

import { BellIcon, TelegramIcon, WhatsAppIcon } from "@/components/icons";
import {
  buildStockNotifyMessage,
  productNotifyUrl,
  telegramOrderUrl,
  whatsappSendUrl,
} from "@/lib/order-links";
import { useI18n } from "@/components/I18nProvider";

export default function NotifyChannelButtons({
  productName,
  productId,
  productUrl,
  variantLabel,
  channels,
  compact = false,
}: {
  productName: string;
  productId: string;
  productUrl?: string | null;
  variantLabel?: string | null;
  channels: { whatsapp: string | null; telegram: string | null };
  compact?: boolean;
}) {
  const { t } = useI18n();
  const url = productNotifyUrl({ id: productId, url: productUrl });
  const message = buildStockNotifyMessage({
    productName,
    productUrl: url,
    variantLabel,
  });
  const whatsappHref = whatsappSendUrl(channels.whatsapp, message);
  const telegramHref = telegramOrderUrl(channels.telegram, message);
  const label = compact ? t("notify.short") : null;

  if (!whatsappHref && !telegramHref) {
    if (compact) {
      return (
        <button type="button" className="buy-btn pdp-notify__disabled" disabled>
          <BellIcon size={16} />
          {t("notify.short")}
        </button>
      );
    }
    return (
      <div className="pdp-notify">
        <div className="pdp-notify__label">
          <BellIcon size={16} />
          <span>{t("notify.heading")}</span>
        </div>
        <button type="button" className="buy-btn pdp-notify__disabled" disabled>
          <BellIcon size={18} />
          {t("notify.disabled")}
        </button>
        <p className="pdp-notify__hint">{t("notify.noChannels")}</p>
      </div>
    );
  }

  const buttons = (
    <div className="product-card__buy">
      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="buy-btn buy-btn--whatsapp"
          onClick={(e) => e.stopPropagation()}
        >
          <WhatsAppIcon size={compact ? 16 : 18} />
          {compact ? (
            label
          ) : (
            <span>
              <span className="pdp-notify__kicker">{t("notify.via")}</span> {t("common.whatsapp")}
            </span>
          )}
        </a>
      )}
      {telegramHref && (
        <a
          href={telegramHref}
          target="_blank"
          rel="noopener noreferrer"
          className="buy-btn buy-btn--telegram"
          onClick={(e) => e.stopPropagation()}
        >
          <TelegramIcon size={compact ? 16 : 18} />
          {compact ? (
            label
          ) : (
            <span>
              <span className="pdp-notify__kicker">{t("notify.via")}</span> {t("common.telegram")}
            </span>
          )}
        </a>
      )}
    </div>
  );

  if (compact) return buttons;

  return (
    <div className="pdp-notify">
      <div className="pdp-notify__label">
        <BellIcon size={16} />
        <span>{t("notify.heading")}</span>
      </div>
      {buttons}
    </div>
  );
}
