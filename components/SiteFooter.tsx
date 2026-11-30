import Image from "next/image";
import Link from "next/link";
import { BRAND, brandDescription, brandName } from "@/lib/brand";
import { getMainCategories } from "@/lib/api";
import { SITE_URL } from "@/lib/site";
import { buildShopHref } from "@/lib/shop-href";
import { getLocale, getT } from "@/lib/i18n/server";
import { AppleIcon, BagIcon, GooglePlayIcon, HomeIcon, PercentIcon, SellIcon, StoreIcon, TagIcon } from "./icons";

const QUICK_LINKS = [
  { href: "/", label: "nav.home", Icon: HomeIcon },
  { href: "/stores", label: "nav.stores", Icon: StoreIcon },
  { href: "/shop", label: "nav.products", Icon: BagIcon },
  { href: "/offers", label: "nav.offers", Icon: TagIcon },
  { href: "/shop?section=discounted", label: "nav.discounted", Icon: PercentIcon },
] as const;

// MaredShop footer on every page
export default async function SiteFooter() {
  const [t, locale, categories] = await Promise.all([
    getT(),
    getLocale(),
    getMainCategories()
      .then((c) => c.items.filter((cat) => cat.product_count > 0).slice(0, 8))
      .catch(() => []),
  ]);

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <Link href="/" className="brand brand--footer">
            <Image src={BRAND.logo} alt="" width={56} height={56} className="brand__logo" />
            <span className="brand__name">
              {locale === "en" ? (
                <>
                  Mared<span className="brand__accent">Shop</span>
                </>
              ) : locale === "he" ? (
                <>
                  מארד<span className="brand__accent">שופ</span>
                </>
              ) : (
                <>
                  مارد<span className="brand__accent">شوب</span>
                </>
              )}
            </span>
          </Link>
          <p>{brandDescription(locale)}</p>
          <a href="https://mared.site/" target="_blank" rel="noopener noreferrer" className="site-footer__cta">
            <SellIcon size={18} />
            {t("footer.openStore")}
          </a>

          <div className="app-badges">
            <span className="app-badges__title">{t("footer.getApp")}</span>
            <div className="app-badges__row">
              {[
                { key: "ios", url: BRAND.appStoreUrl, Icon: AppleIcon, small: t("footer.appStoreSmall"), big: "App Store" },
                { key: "android", url: BRAND.playStoreUrl, Icon: GooglePlayIcon, small: t("footer.playStoreSmall"), big: "Google Play" },
              ].map(({ key, url, Icon, small, big }) => {
                const content = (
                  <>
                    <Icon size={26} className="app-badge__icon" />
                    <span className="app-badge__text" dir="ltr">
                      <span className="app-badge__small">{small}</span>
                      <span className="app-badge__big">{big}</span>
                    </span>
                  </>
                );
                return url ? (
                  <a key={key} href={url} target="_blank" rel="noopener noreferrer" className="app-badge">
                    {content}
                  </a>
                ) : (
                  <span key={key} className="app-badge">
                    {content}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <nav aria-label={t("footer.quickLinks")}>
          <h2 className="site-footer__heading">{t("footer.quickLinks")}</h2>
          <ul className="site-footer__list">
            {QUICK_LINKS.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href}>
                  <Icon size={16} />
                  {t(label)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {categories.length > 0 && (
          <nav aria-label={t("home.mainCategories")}>
            <h2 className="site-footer__heading">{t("home.mainCategories")}</h2>
            <ul className="site-footer__list">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={buildShopHref({}, { main_category_id: c.id })}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div>
          <h2 className="site-footer__heading">{t("footer.whyUs")}</h2>
          <ul className="site-footer__list site-footer__list--plain">
            <li>{t("footer.why1")}</li>
            <li>{t("footer.why2")}</li>
            <li>{t("footer.why3")}</li>
          </ul>
        </div>
      </div>

      <div className="container site-footer__bottom">
        <span>
          © {new Date().getFullYear()} {brandName(locale)} · {new URL(SITE_URL).host}
        </span>
        <nav className="site-footer__legal" aria-label={t("marketPolicy.nav")}>
          <Link href="/terms">{t("footer.terms")}</Link>
          <Link href="/privacy">{t("footer.privacy")}</Link>
        </nav>
      </div>
    </footer>
  );
}
