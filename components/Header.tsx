import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { BRAND, brandName } from "@/lib/brand";
import { getLocale } from "@/lib/i18n/server";
import { getMainCategories, getMarketStores, type MainCategory } from "@/lib/api";
import CartBadge from "./cart/CartBadge";
import HeaderSearch, { HeaderSearchFallback } from "./HeaderSearch";
import Ticker from "./Ticker";
import MegaMenus from "./header/MegaMenus";
import MobileMenu from "./header/MobileMenu";
import HeaderHeight from "./header/HeaderHeight";
import LanguageSwitcher from "./LanguageSwitcher";

const MENU_STORES = 11;

// MaredShop header on every page: brand, search, cart + mega menus row
export default async function Header() {
  const [locale, categories, stores] = await Promise.all([
    getLocale(),
    getMainCategories()
      .then((c) => c.items)
      .catch(() => [] as MainCategory[]),
    getMarketStores({ limit: MENU_STORES }).catch(() => null),
  ]);

  return (
    <>
      <Suspense fallback={<div className="ticker-wrap store-home-ticker" aria-hidden />}>
        <Ticker />
      </Suspense>
      <header className="header header--solid header--market">
        <div className="container header__inner">
          <Link href="/" className="brand" aria-label={brandName(locale)}>
            <Image src={BRAND.logo} alt="" width={48} height={48} className="brand__logo" priority />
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

          <Suspense fallback={<HeaderSearchFallback />}>
            <HeaderSearch />
          </Suspense>

          <nav className="header__nav">
            <CartBadge />
            <LanguageSwitcher />
            {/* Phones: hamburger + drawer instead of the mega-menu row */}
            <Suspense fallback={null}>
              <MobileMenu
                categories={categories}
                stores={stores?.items ?? []}
                storeTotal={stores?.pagination.total ?? 0}
              />
            </Suspense>
          </nav>
        </div>

        <MegaMenus
          categories={categories}
          stores={stores?.items ?? []}
          storeTotal={stores?.pagination.total ?? 0}
        />
        <HeaderHeight />
      </header>
    </>
  );
}
