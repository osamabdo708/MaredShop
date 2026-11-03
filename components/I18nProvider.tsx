"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LOCALE, createT, type Locale, type Translate } from "@/lib/i18n/messages";

const I18nContext = createContext<{ locale: Locale; t: Translate }>({
  locale: DEFAULT_LOCALE,
  t: createT(DEFAULT_LOCALE),
});

export default function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, t: createT(locale) }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
