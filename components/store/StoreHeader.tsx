import CrumbsStrip from "@/components/CrumbsStrip";
import Breadcrumb from "@/components/Breadcrumb";
import Image from "next/image";
import Link from "next/link";
import type { Store } from "@/lib/api";
import { availablePolicies } from "@/lib/policies";
import { formatPrice } from "@/lib/format";
import { storePath } from "@/lib/paths";
import { buildShopHref } from "@/lib/shop-href";
import SafeImage from "@/components/SafeImage";
import {
  BagIcon,
  CheckCircleIcon,
  MailIcon,
  PhoneIcon,
  FacebookIcon,
  GiftIcon,
  InstagramIcon,
  LocationIcon,
  StoreIcon,
  TagIcon,
  TelegramIcon,
  TikTokIcon,
  WhatsAppIcon,
} from "@/components/icons";
import StoreHeaderFrame from "./StoreHeaderFrame";
import StoreTabs from "./StoreTabs";
import { getT } from "@/lib/i18n/server";

const PAY_CASH_ICON = "https://cdn-icons-png.flaticon.com/512/9400/9400233.png";
const PAY_CARD_ICON = "https://cdn-icons-png.flaticon.com/512/16174/16174514.png";

export type HeaderCategory = { id: string; name: string; count: number; href: string };

const SOCIALS = [
  { key: "facebook", Icon: FacebookIcon, label: "common.facebook" },
  { key: "instagram", Icon: InstagramIcon, label: "common.instagram" },
  { key: "tiktok", Icon: TikTokIcon, label: "common.tiktok" },
] as const;

// The store's profile inside MaredShop: cover, logo, details, contact and tabs.
// Full size on the store's home page, compact on its other pages.
export default async function StoreHeader({
  store,
  productCount,
  offerCount,
  wholesaleCount = 0,
  categories,
}: {
  /** Products with built-in wholesale prices (the tab shows only when > 0) */
  wholesaleCount?: number;
  store: Store;
  /** Category chips (already filtered to ones with products) */
  categories: HeaderCategory[];
  productCount: number | null;
  offerCount: number;
}) {
  const t = await getT();
  const base = storePath(store.slug);
  const bg = store.hero_background;
  const tagline = (store.description ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const location = [store.address, store.country?.name].filter(Boolean).join(" · ");
  const whatsapp = store.channels?.buy_now?.whatsapp;
  const telegram = store.channels?.buy_now?.telegram;
  const socials = SOCIALS.flatMap(({ key, Icon, label }) => {
    const url = store.channels?.social?.[key]?.url;
    return url ? [{ key, Icon, label: t(label), url }] : [];
  });
  const free = store.free_shipping?.enabled ? store.free_shipping : null;

  const phone = (store.phone ?? whatsapp ?? "").replace(/[^\d]/g, "");
  const policies = availablePolicies(store);

  const tabs = [
    { href: base, label: t("nav.storeHome"), exact: true, icon: "home" as const },
    { href: buildShopHref({}, {}, base), label: t("nav.storeProducts"), exact: false, count: productCount, icon: "products" as const },
    ...(wholesaleCount > 0
      ? [
          {
            href: buildShopHref({}, { wholesale: true }, base),
            label: t("nav.wholesale"),
            exact: false,
            count: wholesaleCount,
            match: { param: "wholesale", value: "1" },
            icon: "wholesale" as const,
          },
        ]
      : []),
    { href: `${base}/offers`, label: t("nav.offers"), exact: false, count: offerCount || null, icon: "offers" as const },
    {
      href: buildShopHref({}, { section: "discounted" }, base),
      label: t("nav.discounted"),
      exact: false,
      match: { param: "section", value: "discounted" },
      icon: "discounted" as const,
    },
    ...policies.map((p) => ({ href: `${base}${p.path}`, label: t(p.title), exact: true, minor: true })),
  ];

  return (
    <StoreHeaderFrame home={base}>
      <CrumbsStrip
          items={[{ label: t("nav.stores"), href: "/stores" }, { label: store.name }]}
        />
      <div className="container">

        <div className="shead__card">
          <div className="shead__cover" aria-hidden>
            {bg?.type === "video" && (
              <video className="shead__media" src={bg.url} autoPlay muted loop playsInline preload="metadata" />
            )}
            {bg?.type === "image" && (
              <Image src={bg.url} alt="" fill priority sizes="(max-width: 1440px) 100vw, 1408px" className="shead__media" />
            )}
            <span className="shead__shade" />
          </div>

          <div className="shead__body">
            <Link href={base} className="shead__logo" aria-label={store.name}>
              {store.logo_url ? (
                <SafeImage src={store.logo_url} alt="" width={120} height={120} className="shead__logo-img" priority />
              ) : (
                <StoreIcon size={40} />
              )}
            </Link>

            <div className="shead__info">
              <h1 className="shead__name">
                <Link href={base}>{store.name}</Link>
                <span className="shead__badge" title={t("store.onMared")}>
                  <CheckCircleIcon size={16} />
                  {t("store.onMared")}
                </span>
              </h1>
              {tagline.length > 0 && (
                <p className="shead__tagline" dir="auto">
                  {tagline.join(" ")}
                </p>
              )}
              <ul className="shead__meta">
                {location && (
                  <li>
                    <LocationIcon size={15} />
                    {location}
                  </li>
                )}
                {productCount != null && (
                  <li>
                    <BagIcon size={15} />
                    {t("common.products", { n: productCount })}
                  </li>
                )}
                {offerCount > 0 && (
                  <li>
                    <TagIcon size={15} />
                    {t("store.offersCount", { n: offerCount })}
                  </li>
                )}
                <li className="shead__pay">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={PAY_CASH_ICON} alt="" width={22} height={22} className="shead__pay-icon" />
                  {t("footer.cashOnDelivery")}
                </li>
                {store.electronic_payment_activated && (
                  <li className="shead__pay">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={PAY_CARD_ICON} alt="" width={30} height={20} className="shead__pay-icon shead__pay-icon--card" />
                    {t("footer.cardPayment")}
                  </li>
                )}
                {free && (
                  <li className="shead__meta--good">
                    <GiftIcon size={15} />
                    {free.min_order > 0
                      ? t("store.freeShippingFrom", { price: formatPrice(free.min_order) })
                      : t("features.freeShippingAll")}
                  </li>
                )}
              </ul>
            </div>

            <div className="shead__actions">
              {whatsapp && (
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shead__btn shead__btn--wa"
                >
                  <WhatsAppIcon size={18} />
                  {t("common.whatsapp")}
                </a>
              )}
              {telegram && (
                <a
                  href={`https://t.me/${telegram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shead__btn shead__btn--tg"
                >
                  <TelegramIcon size={18} />
                  {t("common.telegram")}
                </a>
              )}
              {phone && (
                <a href={`tel:+${phone}`} className="shead__icon-btn" aria-label={`+${phone}`} title={`+${phone}`}>
                  <PhoneIcon size={18} />
                </a>
              )}
              {store.email && (
                <a href={`mailto:${store.email}`} className="shead__icon-btn" aria-label={store.email} title={store.email}>
                  <MailIcon size={18} />
                </a>
              )}
              {socials.map(({ key, Icon, label, url }) => (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shead__icon-btn"
                  aria-label={label}
                  title={label}
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {categories.length > 0 && (
            <nav className="shead__cats" aria-label={t("home.categories")}>
              <span className="shead__cats-label">{t("home.categories")}</span>
              <div className="shead__cats-list">
                {categories.map((c) => (
                  <Link key={c.id} href={c.href} className="shead__cat">
                    {c.name}
                    <span className="shead__cat-count">{c.count}</span>
                  </Link>
                ))}
              </div>
            </nav>
          )}

          <StoreTabs tabs={tabs} />
        </div>
      </div>
    </StoreHeaderFrame>
  );
}
