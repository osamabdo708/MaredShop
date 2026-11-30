"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MainCategory, MarketStore } from "@/lib/api";
import { buildShopHref } from "@/lib/shop-href";
import { storePath } from "@/lib/paths";
import { categoryIcon } from "@/components/market/categoryIcon";
import SafeImage from "@/components/SafeImage";
import { BagIcon, PercentIcon, SparklesIcon, StoreIcon, BadgeStarIcon, BoxIcon, SellIcon, TagIcon } from "@/components/icons";
import { useI18n } from "@/components/I18nProvider";

type Menu = "categories" | "stores" | null;

function Caret({ open }: { open: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden
      className={`mega__caret${open ? " mega__caret--open" : ""}`}
    >
      <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// Second header row: categories + stores mega menus and quick links.
// Opens on hover (desktop) and on click/tap; Escape, outside clicks and
// navigation close it.
export default function MegaMenus({
  categories,
  stores,
  storeTotal,
}: {
  categories: MainCategory[];
  stores: MarketStore[];
  storeTotal: number;
}) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState<Menu>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef(0);

  useEffect(() => setOpen(null), [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(null);
    }
    function onClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const hoverOpen = (menu: Menu) => () => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setOpen(menu), 80);
  };
  const hoverClose = () => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setOpen(null), 160);
  };
  const toggle = (menu: Menu) => () => setOpen((cur) => (cur === menu ? null : menu));

  const quickLinks = [
    { href: "/shop", label: t("nav.allProducts"), Icon: BagIcon },
    { href: buildShopHref({}, { wholesale: true }), label: t("nav.wholesale"), Icon: BoxIcon },
    { href: "/offers", label: t("nav.offers"), Icon: TagIcon },
    { href: buildShopHref({}, { section: "discounted" }), label: t("nav.deals"), Icon: PercentIcon },
    { href: buildShopHref({}, { section: "top-selling" }), label: t("nav.bestSellers"), Icon: BadgeStarIcon },
    { href: "/shop?sort=newest", label: t("nav.newArrivals"), Icon: SparklesIcon },
  ];

  return (
    <div className="mega" ref={rootRef} onMouseLeave={hoverClose}>
      <div className="container mega__bar">
        <div className="mega__item" onMouseEnter={hoverOpen("categories")}>
          <button
            type="button"
            className={`mega__trigger mega__trigger--primary${open === "categories" ? " mega__trigger--open" : ""}`}
            aria-expanded={open === "categories"}
            aria-controls="mega-categories"
            onClick={toggle("categories")}
          >
            <span className="mega__burger" aria-hidden>
              <span />
              <span />
              <span />
            </span>
            {t("nav.allCategories")}
            <Caret open={open === "categories"} />
          </button>
        </div>

        <div className="mega__item" onMouseEnter={hoverOpen("stores")}>
          <button
            type="button"
            className={`mega__trigger${open === "stores" ? " mega__trigger--open" : ""}`}
            aria-expanded={open === "stores"}
            aria-controls="mega-stores"
            onClick={toggle("stores")}
          >
            <StoreIcon size={18} />
            {t("nav.stores")}
            <Caret open={open === "stores"} />
          </button>
        </div>

        <span className="mega__sep" aria-hidden />

        <nav className="mega__links" aria-label={t("nav.quickLinks")} onMouseEnter={hoverClose}>
          {quickLinks.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className="mega__link">
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </nav>

        <a href="https://mared.site/" target="_blank" rel="noopener noreferrer" className="mega__sell">
          <SellIcon size={17} />
          {t("nav.sellWithUs")}
        </a>
      </div>

      {/* Categories panel */}
      <div
        id="mega-categories"
        className={`mega__panel${open === "categories" ? " mega__panel--open" : ""}`}
        onMouseEnter={hoverOpen("categories")}
        hidden={open !== "categories"}
      >
        <div className="container mega__panel-inner">
          <div className="mega__panel-head">
            <div>
              <strong>{t("home.mainCategories")}</strong>
              <span>{t("home.mainCategoriesSubtitle")}</span>
            </div>
            <Link href="/shop" className="mega__more">
              {t("common.allProducts")} <span aria-hidden className="dir-arrow">←</span>
            </Link>
          </div>
          <ul className="mega-cats">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={buildShopHref({}, { main_category_id: c.id })}
                  className={`mega-cat${c.product_count === 0 ? " mega-cat--empty" : ""}${c.image_url ? " mega-cat--image" : ""}`}
                >
                  {c.image_url ? (
                    <SafeImage
                      src={c.image_url}
                      alt=""
                      fill
                      sizes="(max-width: 760px) 50vw, 340px"
                      className="mega-cat__img"
                    />
                  ) : (
                    <span className="mega-cat__icon" aria-hidden>
                      {categoryIcon(c.slug, c.name)}
                    </span>
                  )}
                  <span className="mega-cat__text">
                    <span className="mega-cat__name">{c.name}</span>
                    <span className="mega-cat__count">
                      {c.product_count > 0 ? t("common.products", { n: c.product_count }) : t("home.comingSoon")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Stores panel */}
      <div
        id="mega-stores"
        className={`mega__panel${open === "stores" ? " mega__panel--open" : ""}`}
        onMouseEnter={hoverOpen("stores")}
        hidden={open !== "stores"}
      >
        <div className="container mega__panel-inner">
          <div className="mega__panel-head">
            <div>
              <strong>{t("home.stores")}</strong>
              <span>{t("home.storesSubtitle", { n: storeTotal })}</span>
            </div>
            <Link href="/stores" className="mega__more">
              {t("nav.seeMoreStores")} <span aria-hidden className="dir-arrow">←</span>
            </Link>
          </div>
          {stores.length === 0 ? (
            <p className="mega__empty">{t("stores.empty")}</p>
          ) : (
            <ul className="mega-stores">
              {stores.map((s) => (
                <li key={s.id}>
                  <Link href={storePath(s.slug)} className="mega-store">
                    <span className="mega-store__logo">
                      {s.logo_url ? (
                        <SafeImage src={s.logo_url} alt="" width={64} height={64} className="mega-store__img" />
                      ) : (
                        <StoreIcon size={24} />
                      )}
                    </span>
                    <span className="mega-store__name" dir="auto">
                      {s.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
