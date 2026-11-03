import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Store } from "@/lib/api";
import CartBadge from "./cart/CartBadge";
import HeaderSearch, { HeaderSearchFallback } from "./HeaderSearch";
import Ticker from "./Ticker";
import { HomeIcon, StoreIcon, TagIcon } from "./icons";
import LanguageSwitcher from "./LanguageSwitcher";
import { getT } from "@/lib/i18n/server";

const NAV_LINKS = [
  { href: "/", label: "nav.home", Icon: HomeIcon },
  { href: "/shop", label: "nav.shop", Icon: StoreIcon },
  { href: "/offers", label: "nav.offers", Icon: TagIcon },
] as const;

export default async function Header({
  store,
  variant = "overlay",
}: {
  store: Store;
  // "overlay" sits on top of the hero media; "solid" is for regular pages
  variant?: "overlay" | "solid";
}) {
  const t = await getT();

  const header = (
    <header className={`header header--${variant}`}>
      <div className="container header__inner">
        <Link href="/" className="brand">
          {store.logo_url && (
            <Image
              src={store.logo_url}
              alt={store.name}
              width={48}
              height={48}
              className="brand__logo"
              priority
            />
          )}
          <span className="brand__name">{store.name}</span>
        </Link>

        <Suspense fallback={<HeaderSearchFallback />}>
          <HeaderSearch />
        </Suspense>

        <nav className="header__nav">
          {/* Text on desktop, icon buttons on mobile */}
          {NAV_LINKS.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className="header__nav-link" aria-label={t(label)}>
              <Icon size={20} className="header__nav-icon" />
              <span className="header__nav-text">{t(label)}</span>
            </Link>
          ))}
          <CartBadge />
          <LanguageSwitcher />
        </nav>
      </div>
    </header>
  );

  const ticker = (
    <Suspense fallback={<div className="ticker-wrap store-home-ticker" aria-hidden />}>
      <Ticker />
    </Suspense>
  );

  // Over the hero, ticker + header float together on top of the media.
  // On regular pages they stay separate so the header can stick on scroll.
  return variant === "overlay" ? (
    <div className="site-top site-top--overlay">
      {ticker}
      {header}
    </div>
  ) : (
    <>
      {ticker}
      {header}
    </>
  );
}
