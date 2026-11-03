"use client";

import { useEffect, useState } from "react";

const MOBILE = "(max-width: 960px)";

// Sidebar filter card: always open on desktop, closed by default on mobile
export default function FilterCard({
  summary,
  children,
}: {
  summary: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE);
    setOpen(!mq.matches);
    setReady(true);
    // Back to desktop width: the toggle is hidden there, so reopen it
    const onChange = (e: MediaQueryListEvent) => {
      if (!e.matches) setOpen(true);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <details
      className="filter-card"
      open={open}
      data-ready={ready || undefined}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="filter-card__toggle">{summary}</summary>
      {children}
    </details>
  );
}
