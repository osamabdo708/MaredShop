"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { ChevronIcon } from "@/components/icons";
import { useI18n } from "@/components/I18nProvider";

const AUTOPLAY_MS = 6000;

// Full-width slides with native swipe (scroll-snap), dots, arrows and autoplay
export default function OffersSlider({ children }: { children: React.ReactNode }) {
  const slides = Children.toArray(children);
  const count = slides.length;

  const { t } = useI18n();
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = useCallback((i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    // In RTL scrollLeft runs from 0 to negative values
    el.scrollTo({ left: (rtl ? -1 : 1) * i * el.clientWidth, behavior: "smooth" });
  }, []);

  // Keep the active dot in sync with swipes
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onScroll = () => {
      setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => goTo((index + 1) % count), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [index, count, paused, goTo]);

  return (
    <div
      className="offers-slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      <div ref={trackRef} className="offers-slider__track">
        {slides.map((slide, i) => (
          <div
            key={i}
            className="offers-slider__slide"
            aria-roledescription="slide"
            aria-label={t("slider.slideOf", { i: i + 1, n: count })}
          >
            {slide}
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            className="rail__btn offers-slider__btn offers-slider__btn--prev"
            onClick={() => goTo((index - 1 + count) % count)}
            aria-label={t("slider.prevOffer")}
          >
            <ChevronIcon direction="right" />
          </button>
          <button
            type="button"
            className="rail__btn offers-slider__btn offers-slider__btn--next"
            onClick={() => goTo((index + 1) % count)}
            aria-label={t("slider.nextOffer")}
          >
            <ChevronIcon direction="left" />
          </button>

          <div className="offers-slider__dots">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`offers-slider__dot${i === index ? " offers-slider__dot--active" : ""}`}
                onClick={() => goTo(i)}
                aria-label={t("slider.goTo", { i: i + 1 })}
                aria-current={i === index ? "true" : undefined}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
