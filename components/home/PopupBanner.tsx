"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Banner } from "@/lib/api";
import { useI18n } from "@/components/I18nProvider";
import { BannerFrame } from "./BannerFrame";

function storageKey(banner: Banner) {
  return `banner-popup:${banner.url}`;
}

export default function PopupBanner({ banner, storeSlug }: { banner: Banner; storeSlug: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(storageKey(banner))) return;
    } catch {
      // Private mode can block sessionStorage; still show the banner
    }
    setOpen(true);
  }, [banner]);

  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(storageKey(banner), "1");
    } catch {
      // ignore
    }
    setOpen(false);
  }, [banner]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") dismiss();
    }
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, dismiss]);

  if (!open) return null;

  return createPortal(
    <div className="modal banner-popup" onClick={dismiss}>
      <div
        className="modal__dialog banner-popup__dialog"
        role="dialog"
        aria-modal="true"
        aria-label={t("home.popupBanner")}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal__close banner-popup__close"
          onClick={dismiss}
          aria-label={t("common.close")}
        >
          ×
        </button>
        <BannerFrame
          banner={banner}
          storeSlug={storeSlug}
          className="banner banner-popup__frame"
          sizes="(max-width: 560px) 92vw, 520px"
          fill={false}
          label={t("home.bannerLink")}
          onNavigate={dismiss}
        />
      </div>
    </div>,
    document.body,
  );
}
