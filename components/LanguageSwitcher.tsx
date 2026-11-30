"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_COOKIE, LOCALE_NAMES, type Locale } from "@/lib/i18n/messages";
import { useI18n } from "./I18nProvider";

const ONE_YEAR = 60 * 60 * 24 * 365;
const SHORT: Record<Locale, string> = { ar: "AR", en: "EN", he: "HE" };

// Language menu (Arabic / English / Hebrew); the choice is kept in a cookie
export default function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <div className="lang-menu" ref={ref}>
      <button
        type="button"
        className="lang-switch"
        onClick={() => setOpen((v) => !v)}
        disabled={pending}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("lang.switchLabel")}
        title={t("lang.switchLabel")}
      >
        {SHORT[locale]}
      </button>
      {open && (
        <ul className="lang-menu__list" role="listbox" aria-label={t("lang.switchLabel")}>
          {LOCALES.map((l) => (
            <li key={l}>
              <button
                type="button"
                role="option"
                aria-selected={l === locale}
                className={`lang-menu__item${l === locale ? " lang-menu__item--active" : ""}`}
                onClick={() => choose(l)}
              >
                {/* All rows follow the page direction; each name keeps its own script */}
                <span className="lang-menu__code">{SHORT[l]}</span>
                <bdi lang={l}>{LOCALE_NAMES[l]}</bdi>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
