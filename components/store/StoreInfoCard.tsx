import Link from "next/link";
import { getWholesaleProducts, type Store } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { storePath } from "@/lib/paths";
import { buildShopHref } from "@/lib/shop-href";
import SafeImage from "@/components/SafeImage";
import {
  CheckCircleIcon,
  GiftIcon,
  LocationIcon,
  StoreIcon,
  TelegramIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { getT } from "@/lib/i18n/server";

// Card that says which store a page belongs to — the same card on the
// store's products, offers, product, offer and policy pages.
export default async function StoreInfoCard({ store }: { store: Store }) {
  const [t, hasWholesale] = await Promise.all([
    getT(),
    getWholesaleProducts(store.slug, { limit: 1 })
      .then((p) => p.pagination.total > 0)
      .catch(() => false),
  ]);
  const base = storePath(store.slug);
  const tagline = (store.description ?? "").split("\n").map((l) => l.trim()).find(Boolean);
  const location = [store.address, store.country?.name].filter(Boolean).join(" · ");
  const whatsapp = store.channels?.buy_now?.whatsapp;
  const telegram = store.channels?.buy_now?.telegram;
  const free = store.free_shipping?.enabled ? store.free_shipping : null;

  return (
    <aside className="sinfo sinfo--bar" aria-label={store.name}>
      <div className="sinfo__main">
        <Link href={base} className="sinfo__logo" aria-label={store.name}>
          {store.logo_url ? (
            <SafeImage src={store.logo_url} alt="" width={72} height={72} className="sinfo__img" />
          ) : (
            <StoreIcon size={26} />
          )}
        </Link>
        <div className="sinfo__text">
          <Link href={base} className="sinfo__name">
            {store.name}
            <CheckCircleIcon size={16} className="sinfo__check" />
          </Link>
          {tagline && (
            <p className="sinfo__tagline" dir="auto">
              {tagline}
            </p>
          )}
          <ul className="sinfo__meta">
            {location && (
              <li>
                <LocationIcon size={14} />
                {location}
              </li>
            )}
            {free && (
              <li className="sinfo__meta--good">
                <GiftIcon size={14} />
                {free.min_order > 0
                  ? t("store.freeShippingFrom", { price: formatPrice(free.min_order) })
                  : t("features.freeShippingAll")}
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="sinfo__actions">
        <Link href={base} className="sinfo__btn sinfo__btn--primary">
          {t("stores.visit")}
        </Link>
        <Link href={buildShopHref({}, {}, base)} className="sinfo__btn">
          {t("nav.storeProducts")}
        </Link>
        {hasWholesale && (
          <Link href={buildShopHref({}, { wholesale: true }, base)} className="sinfo__btn">
            {t("nav.wholesale")}
          </Link>
        )}
        <Link href={`${base}/offers`} className="sinfo__btn">
          {t("nav.offers")}
        </Link>
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="sinfo__icon sinfo__icon--wa"
            aria-label={t("common.whatsapp")}
            title={t("common.whatsapp")}
          >
            <WhatsAppIcon size={18} />
          </a>
        )}
        {telegram && (
          <a
            href={`https://t.me/${telegram}`}
            target="_blank"
            rel="noopener noreferrer"
            className="sinfo__icon sinfo__icon--tg"
            aria-label={t("common.telegram")}
            title={t("common.telegram")}
          >
            <TelegramIcon size={18} />
          </a>
        )}
      </div>
    </aside>
  );
}
