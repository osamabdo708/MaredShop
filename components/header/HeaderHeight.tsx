"use client";

import { useEffect } from "react";

// Keeps --header-h on <html> equal to the sticky header's real height, so
// sticky sidebars and galleries sit just below it at every screen size.
export default function HeaderHeight() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".header--market");
    if (!header) return;
    const set = () =>
      document.documentElement.style.setProperty("--header-h", `${Math.ceil(header.getBoundingClientRect().height)}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return null;
}
