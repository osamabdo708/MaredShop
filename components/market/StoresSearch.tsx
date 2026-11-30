"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "@/components/icons";
import { useI18n } from "@/components/I18nProvider";

const DEBOUNCE_MS = 250;

// Live store search: the list updates as you type (no submit button)
export default function StoresSearch({ initial }: { initial: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [isPending, startTransition] = useTransition();
  const lastSent = useRef(initial);

  const search = useCallback(
    (raw: string) => {
      const next = raw.trim();
      if (next === lastSent.current) return;
      lastSent.current = next;
      startTransition(() => {
        // A new search starts again from page 1
        router.replace(next ? `/stores?q=${encodeURIComponent(next)}` : "/stores", { scroll: false });
      });
    },
    [router],
  );

  // Live: results follow the typing
  useEffect(() => {
    const timer = setTimeout(() => search(value), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value, search]);

  return (
    <form
      className="market-search market-search--compact market-search--live"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        search(value);
      }}
    >
      <SearchIcon size={20} className="market-search__icon" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t("stores.searchPlaceholder")}
        aria-label={t("stores.searchPlaceholder")}
        className="market-search__input"
        enterKeyHint="search"
        autoComplete="off"
      />
      {isPending && <span className="header-search__spinner market-search__spinner" aria-hidden />}
      <button type="submit" className="btn btn--primary market-search__btn">
        {t("market.search")}
      </button>
    </form>
  );
}
