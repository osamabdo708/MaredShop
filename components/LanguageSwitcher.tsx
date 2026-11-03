"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE } from "@/lib/i18n/messages";
import { useI18n } from "./I18nProvider";

const ONE_YEAR = 60 * 60 * 24 * 365;

// Toggles between Arabic and English; the choice is kept in a cookie
export default function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next = locale === "ar" ? "en" : "ar";

  return (
    <button
      type="button"
      className="lang-switch"
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
        startTransition(() => router.refresh());
      }}
      disabled={pending}
      aria-label={t("lang.switchLabel")}
      title={t("lang.switchLabel")}
      lang={next}
    >
      {next === "en" ? "EN" : "AR"}
    </button>
  );
}
