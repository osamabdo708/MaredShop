"use client";

import { usePathname } from "next/navigation";

// The store's profile header only shows on the store's home page. Its other
// pages (products, product, offers, policies) use a store card in the page.
export default function StoreHeaderFrame({ home, children }: { home: string; children: React.ReactNode }) {
  const pathname = decodeURIComponent(usePathname());
  if (pathname !== decodeURIComponent(home)) return null;
  return <section className="shead">{children}</section>;
}
