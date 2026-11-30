import Image from "next/image";
import Link from "next/link";
import type { MainCategory, MarketStore, Product, StoreRef } from "@/lib/api";
import { BRAND, brandDescription } from "@/lib/brand";
import { formatPrice } from "@/lib/format";
import { productPath, storePath } from "@/lib/paths";
import { buildShopHref } from "@/lib/shop-href";
import SafeImage from "@/components/SafeImage";
import {
  BagIcon,
  GiftIcon,
  SearchIcon,
  SellIcon,
  ShieldCheckIcon,
  StoreIcon,
  TruckIcon,
} from "@/components/icons";
import { categoryIcon } from "./categoryIcon";
import { getLocale, getT } from "@/lib/i18n/server";

const SIDE_STORES = 6;

// Marketplace hero: categories | main banner | stores & today's deal
export default async function MarketHero({
  categories,
  stores,
  storeCount,
  productCount,
  deal,
}: {
  categories: MainCategory[];
  stores: MarketStore[];
  storeCount: number;
  productCount: number;
  /** A discounted product to feature, if any */
  deal: (Product & { store: StoreRef }) | null;
}) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const dealPrice = deal && deal.sale_price != null && deal.sale_price < deal.price ? deal.sale_price : null;

  return (
    <section className="mhero">
      <div className="container mhero__grid">
        {/* Category sidebar */}
        <nav className="mhero__cats" aria-label={t("home.mainCategories")}>
          <h2 className="mhero__cats-title">{t("nav.allCategories")}</h2>
          <ul>
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={buildShopHref({}, { main_category_id: c.id })} className="mhero__cat">
                  <span className="mhero__cat-icon" aria-hidden>
                    {categoryIcon(c.slug, c.name)}
                  </span>
                  <span className="mhero__cat-name">{c.name}</span>
                  {c.product_count > 0 && <span className="mhero__cat-count">{c.product_count}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Main banner */}
        <div className="mhero__main">
          <span className="mhero__glow" aria-hidden />
          <div className="mhero__copy">
            <span className="mhero__kicker">{t("market.kicker")}</span>
            <h1 className="mhero__title">
              {t("market.titleA")} <span>{t("market.titleB")}</span>
            </h1>
            <p className="mhero__lead">{brandDescription(locale)}</p>

            <form action="/shop" className="market-search mhero__search" role="search">
              <SearchIcon size={20} className="market-search__icon" />
              <input
                type="search"
                name="q"
                placeholder={t("search.placeholder")}
                aria-label={t("search.label")}
                className="market-search__input"
                enterKeyHint="search"
              />
              <button type="submit" className="btn btn--primary market-search__btn">
                {t("market.search")}
              </button>
            </form>

            <ul className="mhero__stats">
              <li>
                <strong>{storeCount}</strong> {t("market.statStores")}
              </li>
              <li>
                <strong>{productCount}</strong> {t("market.statProducts")}
              </li>
              <li>
                <strong>1</strong> {t("market.statCart")}
              </li>
            </ul>
          </div>
          <div className="mhero__art" aria-hidden>
            <span className="mhero__halo" />
            <Image src={BRAND.logo} alt="" width={300} height={300} priority className="mhero__logo" />
          </div>
        </div>

        {/* Side: stores + deal */}
        <div className="mhero__side">
          <div className="mhero__card">
            <div className="mhero__card-head">
              <strong>{t("home.stores")}</strong>
              <Link href="/stores">{t("nav.seeMore")}</Link>
            </div>
            <ul className="mhero__stores">
              {stores.slice(0, SIDE_STORES).map((s) => (
                <li key={s.id}>
                  <Link href={storePath(s.slug)} className="mhero__store" title={s.name}>
                    <span className="mhero__store-logo">
                      {s.logo_url ? (
                        <SafeImage src={s.logo_url} alt={s.name} width={56} height={56} className="mhero__store-img" />
                      ) : (
                        <StoreIcon size={20} />
                      )}
                    </span>
                    <span className="mhero__store-name">{s.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {deal ? (
            <Link href={productPath(deal.store.slug, deal.slug)} className="mhero__card mhero__deal">
              <span className="mhero__deal-tag">{t("market.todayDeal")}</span>
              <span className="mhero__deal-media">
                {deal.image_url && (
                  <SafeImage src={deal.image_url} alt={deal.name} fill sizes="240px" className="mhero__deal-img" />
                )}
              </span>
              <span className="mhero__deal-name" dir="auto">
                {deal.name}
              </span>
              <span className="mhero__deal-price">
                {formatPrice(dealPrice ?? deal.price)}
                {dealPrice != null && <del>{formatPrice(deal.price)}</del>}
              </span>
              <span className="mhero__deal-store">{deal.store.name}</span>
            </Link>
          ) : (
            <a href="https://mared.site/" target="_blank" rel="noopener noreferrer" className="mhero__card mhero__sell">
              <strong>{t("market.sellerTitle")}</strong>
              <span className="mhero__sell-link">
                <SellIcon size={18} />
                {t("footer.openStore")}
              </span>
            </a>
          )}
        </div>
      </div>

      {/* Trust strip */}
      <div className="container">
        <ul className="mhero__trust">
          <li>
            <StoreIcon size={26} />
            <span>
              <strong>{t("market.trust1")}</strong>
              {t("market.trust1Text")}
            </span>
          </li>
          <li>
            <BagIcon size={26} />
            <span>
              <strong>{t("market.trust2")}</strong>
              {t("market.trust2Text")}
            </span>
          </li>
          <li>
            <TruckIcon size={26} />
            <span>
              <strong>{t("market.chipDelivery")}</strong>
              {t("market.trust3Text")}
            </span>
          </li>
          <li>
            <ShieldCheckIcon size={26} />
            <span>
              <strong>{t("features.payment")}</strong>
              {t("features.paymentText")}
            </span>
          </li>
          <li className="mhero__trust-gift">
            <GiftIcon size={26} />
            <span>
              <strong>{t("market.trust5")}</strong>
              {t("market.trust5Text")}
            </span>
          </li>
        </ul>
      </div>
    </section>
  );
}
