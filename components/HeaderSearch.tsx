"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchIcon } from "./icons";
import { useI18n } from "@/components/I18nProvider";
import { startPageTransition } from "@/components/PageLoader";

const DEBOUNCE_MS = 250;

// Inside a store, search that store's products; elsewhere search every store
function shopPathFor(pathname: string) {
  const match = pathname.match(/^\/store\/[^/]+/);
  return match ? `${match[0]}/shop` : "/shop";
}

// Set right before navigating to the shop from another page, so the
// search box on the shop page grabs focus when it mounts.
let focusOnNextMount = false;

export default function HeaderSearch() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const SHOP_PATH = shopPathFor(pathname);
  const inStore = SHOP_PATH !== "/shop";
  const onShop = pathname === SHOP_PATH;

  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(onShop ? urlQuery : "");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (onShop && focusOnNextMount) {
      focusOnNextMount = false;
      inputRef.current?.focus();
    }
  }, [onShop]);

  // Follow the URL when it changes from elsewhere (e.g. removing the search tag),
  // but never overwrite what the user is currently typing.
  useEffect(() => {
    if (onShop && document.activeElement !== inputRef.current) {
      setValue(urlQuery);
    }
  }, [onShop, urlQuery]);

  // Live search: update the shop URL shortly after each keystroke
  useEffect(() => {
    if (!onShop) return;
    const next = value.trim();
    if (next === urlQuery) return;

    const t = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set("q", next);
      else params.delete("q");
      params.delete("page");
      const qs = params.toString();

      startTransition(() => {
        router.replace(qs ? `${SHOP_PATH}?${qs}` : SHOP_PATH, { scroll: false });
      });
    }, DEBOUNCE_MS);

    return () => clearTimeout(t);
  }, [value, onShop, urlQuery, searchParams, router, SHOP_PATH]);

  function goToShop() {
    if (onShop) return;
    focusOnNextMount = true;
    startPageTransition();
    router.push(SHOP_PATH);
  }

  return (
    <div className="header-search">
      <SearchIcon size={20} className="header-search__icon" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={goToShop}
        onKeyDown={(e) => {
          // Results are already live; Enter just closes the mobile keyboard
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        placeholder={inStore ? t("search.placeholderStore") : t("search.placeholder")}
        className="header-search__input"
        aria-label={t("search.label")}
        enterKeyHint="search"
        autoComplete="off"
      />
      {isPending && <span className="header-search__spinner" aria-hidden />}
    </div>
  );
}

// Static stand-in rendered while search params are resolving
export function HeaderSearchFallback() {
  const { t } = useI18n();
  return (
    <div className="header-search">
      <SearchIcon size={20} className="header-search__icon" />
      <input
        type="search"
        placeholder={t("search.placeholder")}
        className="header-search__input"
        aria-label={t("search.label")}
        readOnly
      />
    </div>
  );
}
