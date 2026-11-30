"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { MainCategory, MarketStore } from "@/lib/api";
import { BRAND, brandName } from "@/lib/brand";
import { buildShopHref } from "@/lib/shop-href";
import { storePath } from "@/lib/paths";
import { categoryIcon } from "@/components/market/categoryIcon";
import SafeImage from "@/components/SafeImage";
import {
  BadgeStarIcon,
  BagIcon,
  BoxIcon,
  HomeIcon,
  PercentIcon,
  SellIcon,
  SparklesIcon,
  StoreIcon,
  TagIcon,
} from "@/components/icons";
import { useI18n } from "@/components/I18nProvider";

type Section = "categories" | "stores" | null;

// Phone menu: a hamburger that opens a side drawer with links,
// categories and stores. Replaces the mega-menu row on small screens.
export default function MobileMenu({
  categories,
  stores,
  storeTotal,
}: {
  categories: MainCategory[];
  stores: MarketStore[];
  storeTotal: number;
}) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<Section>("categories");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Close after navigating
  useEffect(() => setOpen(false), [pathname, searchParams]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  const links = [
    { href: "/", label: t("nav.home"), Icon: HomeIcon },
    { href: "/shop", label: t("nav.allProducts"), Icon: BagIcon },
    { href: buildShopHref({}, { wholesale: true }), label: t("nav.wholesale"), Icon: BoxIcon },
    { href: "/offers", label: t("nav.offers"), Icon: TagIcon },
    { href: buildShopHref({}, { section: "discounted" }), label: t("nav.deals"), Icon: PercentIcon },
    { href: buildShopHref({}, { section: "top-selling" }), label: t("nav.bestSellers"), Icon: BadgeStarIcon },
    { href: "/shop?sort=newest", label: t("nav.newArrivals"), Icon: SparklesIcon },
  ];

  const toggle = (s: Section) => setSection((cur) => (cur === s ? null : s));

  const drawer = (
    <div className={`mmenu${open ? " mmenu--open" : ""}`} aria-hidden={!open}>
      <div className="mmenu__backdrop" onClick={() => setOpen(false)} />
      <aside
        className="mmenu__panel"
        role="dialog"
        aria-modal="true"
        aria-label={t("nav.menu")}
        inert={!open}
      >
        <div className="mmenu__head">
          <Link href="/" className="brand" onClick={() => setOpen(false)}>
            <Image src={BRAND.logo} alt="" width={36} height={36} className="brand__logo" />
            <span className="brand__name">{brandName(locale)}</span>
          </Link>
          <button
            type="button"
            className="modal__close mmenu__close"
            onClick={() => setOpen(false)}
            aria-label={t("common.close")}
          >
            ×
          </button>
        </div>

        <div className="mmenu__body">
          <nav className="mmenu__links" aria-label={t("nav.quickLinks")}>
            {links.map(({ href, label, Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname + (searchParams.toString() ? `?${searchParams}` : "") === href;
              return (
                <Link key={href} href={href} className={`mmenu__link${active ? " mmenu__link--active" : ""}`}>
                  <span className="mmenu__link-icon">
                    <Icon size={18} />
                  </span>
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Categories */}
          <section className="mmenu__section">
            <button
              type="button"
              className="mmenu__toggle"
              aria-expanded={section === "categories"}
              onClick={() => toggle("categories")}
            >
              <span>{t("nav.allCategories")}</span>
              <span className={`mmenu__caret${section === "categories" ? " mmenu__caret--open" : ""}`} aria-hidden />
            </button>
            {section === "categories" && (
              <ul className="mmenu__cats">
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={buildShopHref({}, { main_category_id: c.id })}
                      className={`mmenu__cat${c.product_count === 0 ? " mmenu__cat--soon" : ""}`}
                    >
                      <span className="mmenu__cat-media">
                        {c.image_url ? (
                          <SafeImage src={c.image_url} alt="" fill sizes="64px" className="mmenu__cat-img" />
                        ) : (
                          <span aria-hidden>{categoryIcon(c.slug, c.name)}</span>
                        )}
                      </span>
                      <span className="mmenu__cat-text">
                        <span className="mmenu__cat-name">{c.name}</span>
                        <span className="mmenu__cat-count">
                          {c.product_count > 0 ? t("common.products", { n: c.product_count }) : t("home.comingSoon")}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Stores */}
          <section className="mmenu__section">
            <button
              type="button"
              className="mmenu__toggle"
              aria-expanded={section === "stores"}
              onClick={() => toggle("stores")}
            >
              <span>
                {t("nav.stores")}
                {storeTotal > 0 && <span className="mmenu__badge">{storeTotal}</span>}
              </span>
              <span className={`mmenu__caret${section === "stores" ? " mmenu__caret--open" : ""}`} aria-hidden />
            </button>
            {section === "stores" && (
              <div className="mmenu__stores-wrap">
                <ul className="mmenu__stores">
                  {stores.map((s) => (
                    <li key={s.id}>
                      <Link href={storePath(s.slug)} className="mmenu__store">
                        <span className="mmenu__store-logo">
                          {s.logo_url ? (
                            <SafeImage src={s.logo_url} alt="" width={48} height={48} className="mmenu__store-img" />
                          ) : (
                            <StoreIcon size={20} />
                          )}
                        </span>
                        <span className="mmenu__store-name">{s.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href="/stores" className="cart-btn mmenu__all-stores">
                  {t("nav.seeMoreStores")}
                </Link>
              </div>
            )}
          </section>
        </div>

        <div className="mmenu__foot">
          <a href="https://mared.site/" target="_blank" rel="noopener noreferrer" className="mmenu__sell">
            <SellIcon size={18} />
            {t("nav.sellWithUs")}
          </a>
        </div>
      </aside>
    </div>
  );

  return (
    <>
      <button
        type="button"
        className="mmenu-btn"
        onClick={() => setOpen(true)}
        aria-label={t("nav.menu")}
        aria-expanded={open}
      >
        <span className="mmenu-btn__bars" aria-hidden>
          <span />
          <span />
          <span />
        </span>
      </button>
      {mounted && createPortal(drawer, document.body)}
    </>
  );
}
