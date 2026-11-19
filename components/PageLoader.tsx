"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useI18n } from "./I18nProvider";
import LogoLoaderMark from "./LogoLoaderMark";

const MIN_VISIBLE_MS = 700;
const MAX_VISIBLE_MS = 10000;

let startNav: (() => void) | null = null;

/** Call before router.push to another page. */
export function startPageTransition() {
  startNav?.();
}

function destinationOf(href: string) {
  try {
    return new URL(href, window.location.href);
  } catch {
    return null;
  }
}

function isInternalNav(url: URL) {
  if (url.origin !== window.location.origin) return false;
  const samePath = url.pathname === window.location.pathname;
  const sameSearch = url.search === window.location.search;
  const sameHash = (url.hash || "") === (window.location.hash || "");
  return !(samePath && sameSearch && sameHash);
}

export default function PageLoader({
  logoUrl,
  storeName,
}: {
  logoUrl: string | null;
  storeName: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);
  const hideTimer = useRef(0);
  const safetyTimer = useRef(0);

  const show = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    window.clearTimeout(safetyTimer.current);
    shownAt.current = Date.now();
    setVisible(true);
    document.documentElement.classList.add("page-loading");
    safetyTimer.current = window.setTimeout(() => {
      document.documentElement.classList.remove("page-loading");
      setVisible(false);
    }, MAX_VISIBLE_MS);
  }, []);

  const hide = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    window.clearTimeout(safetyTimer.current);
    const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - shownAt.current));
    hideTimer.current = window.setTimeout(() => {
      document.documentElement.classList.remove("page-loading");
      setVisible(false);
    }, wait);
  }, []);

  useEffect(() => {
    startNav = show;
    return () => {
      startNav = null;
    };
  }, [show]);

  useEffect(() => {
    hide();
  }, [pathname, searchParams, hide]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) return;
      const url = destinationOf(href);
      if (!url || !isInternalNav(url)) return;
      show();
    }

    function onSubmit(event: SubmitEvent) {
      const form = event.target as HTMLFormElement | null;
      if (!form || form.target === "_blank") return;
      const action = form.getAttribute("action") ?? window.location.href;
      const url = destinationOf(action);
      if (url && isInternalNav(url)) show();
    }

    function onPopState() {
      show();
    }

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, [show]);

  useEffect(() => {
    return () => {
      window.clearTimeout(hideTimer.current);
      window.clearTimeout(safetyTimer.current);
      document.documentElement.classList.remove("page-loading");
    };
  }, []);

  return (
    <div
      className={`page-loader${visible ? " page-loader--on" : ""}`}
      role="status"
      aria-live="polite"
      aria-hidden={!visible}
      aria-label={t("common.loading")}
    >
      <LogoLoaderMark logoUrl={logoUrl} storeName={storeName} />
    </div>
  );
}
