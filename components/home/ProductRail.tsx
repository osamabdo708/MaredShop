"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronIcon } from "@/components/icons";
import { useI18n } from "@/components/I18nProvider";

// Horizontal, snap-scrolling row with prev/next arrows (RTL aware)
export default function ProductRail({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    // In RTL scrollLeft starts at 0 and goes negative toward the end
    const offset = Math.abs(el.scrollLeft);
    setCanPrev(offset > 4);
    setCanNext(offset + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  function scroll(direction: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const amount = el.clientWidth * 0.85 * direction;
    el.scrollBy({ left: rtl ? -amount : amount, behavior: "smooth" });
  }

  return (
    <div className="rail">
      <div ref={trackRef} className="rail__track">
        {children}
      </div>
      {canPrev && (
        <button
          type="button"
          className="rail__btn rail__btn--prev"
          onClick={() => scroll(-1)}
          aria-label={t("common.previous")}
        >
          <ChevronIcon direction="right" />
        </button>
      )}
      {canNext && (
        <button
          type="button"
          className="rail__btn rail__btn--next"
          onClick={() => scroll(1)}
          aria-label={t("common.next")}
        >
          <ChevronIcon direction="left" />
        </button>
      )}
    </div>
  );
}
