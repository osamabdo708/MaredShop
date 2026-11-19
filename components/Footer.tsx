import Image from "next/image";
import Link from "next/link";
import type { Store } from "@/lib/api";
import { SITE_URL } from "@/lib/site";
import { getT } from "@/lib/i18n/server";
import {
  BagIcon,
  DocumentIcon,
  FacebookIcon,
  HomeIcon,
  InstagramIcon,
  LocationIcon,
  TikTokIcon,
  MailIcon,
  PercentIcon,
  PhoneIcon,
  RefreshIcon,
  ShieldCheckIcon,
  TagIcon,
  TelegramIcon,
  WhatsAppIcon,
} from "./icons";

const SOCIAL_ICONS = [
  { key: "facebook", label: "common.facebook", Icon: FacebookIcon },
  { key: "instagram", label: "common.instagram", Icon: InstagramIcon },
  { key: "tiktok", label: "common.tiktok", Icon: TikTokIcon },
] as const;

const QUICK_LINKS = [
  { href: "/", label: "nav.home", Icon: HomeIcon },
  { href: "/shop", label: "nav.shop", Icon: BagIcon },
  { href: "/offers", label: "nav.offers", Icon: TagIcon },
  { href: "/shop?section=discounted", label: "nav.discounted", Icon: PercentIcon },
] as const;

const POLICY_LINKS = [
  { href: "/returns", label: "policy.returns", Icon: RefreshIcon },
  { href: "/privacy", label: "policy.privacy", Icon: ShieldCheckIcon },
  { href: "/terms", label: "policy.terms", Icon: DocumentIcon },
] as const;

export default async function Footer({ store }: { store: Store }) {
  const t = await getT();
  const whatsapp = store.channels?.buy_now?.whatsapp;
  const telegram = store.channels?.buy_now?.telegram;
  const socials = [
    ...SOCIAL_ICONS.flatMap(({ key, label, Icon }) => {
      const social = store.channels?.social?.[key];
      return social?.url ? [{ key, label: t(label), Icon, url: social.url }] : [];
    }),
    ...(whatsapp
      ? [
          {
            key: "whatsapp",
            label: t("common.whatsapp"),
            Icon: WhatsAppIcon,
            url: `https://wa.me/${whatsapp}`,
          },
        ]
      : []),
    ...(telegram
      ? [
          {
            key: "telegram",
            label: t("common.telegram"),
            Icon: TelegramIcon,
            url: `https://t.me/${telegram}`,
          },
        ]
      : []),
  ];
  // Digits only, e.g. "970592907281"
  const phone = (store.phone ?? store.channels?.buy_now?.whatsapp ?? "").replace(/[^\d]/g, "");
  const location = [store.address, store.country?.name]
    .filter(Boolean)
    .join(t("common.listSeparator"));

  return (
    <footer id="contact" className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          {store.logo_url && (
            <Image
              src={store.logo_url}
              alt={store.name}
              width={72}
              height={72}
              className="brand__logo"
            />
          )}
          <h2>{store.name}</h2>
          {location && (
            <p className="footer__location">
              <span className="footer__contact-icon">
                <LocationIcon size={18} />
              </span>
              {location}
            </p>
          )}
          {socials.length > 0 && (
            <div className="footer__socials">
              {socials.map(({ key, label, Icon, url }) => (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer__social"
                  aria-label={label}
                  title={label}
                >
                  <Icon size={20} />
                </a>
              ))}
            </div>
          )}
        </div>

        <nav className="footer__quick" aria-label={t("footer.quickLinks")}>
          <h2 className="footer__heading">{t("footer.quickLinks")}</h2>
          <ul className="footer__quick-list">
            {QUICK_LINKS.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} className="footer__quick-link">
                  <span className="footer__contact-icon">
                    <Icon size={18} />
                  </span>
                  {t(label)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="footer__quick" aria-label={t("policy.storePolicies")}>
          <h2 className="footer__heading">{t("footer.policies")}</h2>
          <ul className="footer__quick-list">
            {POLICY_LINKS.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} className="footer__quick-link">
                  <span className="footer__contact-icon">
                    <Icon size={18} />
                  </span>
                  {t(label)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {(store.email || phone) && (
          <div className="footer__contact">
            <h2 className="footer__heading">{t("footer.contact")}</h2>
            <ul className="footer__contact-list">
              {phone && (
                <li>
                  <a href={`tel:+${phone}`} className="footer__contact-item">
                    <span className="footer__contact-icon">
                      <PhoneIcon size={18} />
                    </span>
                    <span dir="ltr">+{phone}</span>
                  </a>
                </li>
              )}
              {store.email && (
                <li>
                  <a href={`mailto:${store.email}`} className="footer__contact-item">
                    <span className="footer__contact-icon">
                      <MailIcon size={18} />
                    </span>
                    <span dir="ltr">{store.email}</span>
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      <div className="container footer__bottom">
        <div className="footer__legal">
          <span>
            © {new Date().getFullYear()} {new URL(SITE_URL).host}
          </span>
          <a
            href="https://mared.site/"
            target="_blank"
            rel="noopener noreferrer"
            className="powered-by"
            dir="ltr"
          >
            Powered by Mared
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://i.ibb.co/VYRFszG1/Picsart-26-04-08-12-38-30-475.png"
              alt=""
              width={22}
              height={22}
              className="powered-by__icon"
            />
          </a>
        </div>
        <p className="footer__pay">
          {store.electronic_payment_activated && (
            <>
              <span className="footer__pay-method">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://cdn-icons-png.flaticon.com/512/16174/16174514.png"
                  alt=""
                  width={56}
                  height={36}
                  className="footer__pay-icon"
                />
                {t("footer.cardPayment")}
              </span>
              <span className="footer__pay-sep" aria-hidden>
                |
              </span>
            </>
          )}
          <span className="footer__pay-method">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://cdn-icons-png.flaticon.com/512/9400/9400233.png"
              alt=""
              width={36}
              height={36}
              className="footer__pay-icon footer__pay-icon--cash"
            />
            {t("footer.cashOnDelivery")}
          </span>
        </p>
      </div>
    </footer>
  );
}
