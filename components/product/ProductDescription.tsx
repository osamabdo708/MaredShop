"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/I18nProvider";

// Description clamped to two lines, with a toggle when there is more
export default function ProductDescription({ text }: { text: string }) {
  const { t } = useI18n();
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Re-check on resize, since the line count depends on the width
    const check = () => {
      if (!el.classList.contains("pdp__description--clamped")) return;
      setOverflows(el.scrollHeight > el.clientHeight + 1);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <p
        ref={ref}
        className={`pdp__description${expanded ? "" : " pdp__description--clamped"}`}
      >
        {text}
      </p>
      {overflows && (
        <button
          type="button"
          className="pdp__more"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          {expanded ? t("product.showLess") : t("product.showMore")}
        </button>
      )}
    </>
  );
}
