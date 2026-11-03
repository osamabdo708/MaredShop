import type { Offer, Store } from "@/lib/api";
import { offerOrderText } from "@/lib/offers";
import { TelegramIcon, WhatsAppIcon } from "@/components/icons";
import { getT } from "@/lib/i18n/server";

export default async function OfferOrderButtons({ offer, store }: { offer: Offer; store: Store }) {
  const whatsapp = store.channels?.buy_now?.whatsapp;
  const telegram = store.channels?.buy_now?.telegram;
  if (!whatsapp && !telegram) return null;
  const t = await getT();

  return (
    <div className="offer-order">
      {whatsapp && (
        <a
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(offerOrderText(offer))}`}
          target="_blank"
          rel="noopener noreferrer"
          className="buy-btn buy-btn--whatsapp"
        >
          <WhatsAppIcon size={16} />
          {t("offers.order")}
        </a>
      )}
      {telegram && (
        <a
          href={`https://t.me/${telegram}`}
          target="_blank"
          rel="noopener noreferrer"
          className="buy-btn buy-btn--telegram"
        >
          <TelegramIcon size={16} />
          {t("offers.order")}
        </a>
      )}
    </div>
  );
}
