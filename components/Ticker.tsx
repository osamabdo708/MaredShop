import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { getOffers, getProducts } from "@/lib/api";
import { offerHref } from "@/lib/offers";
import { getT } from "@/lib/i18n/server";

const LATEST_COUNT = 6;
const SECONDS_PER_ITEM = 6;

type Item = { key: string; content: ReactNode; href?: string };

// Scrolling announcement bar: latest offers first, then the newest products
export default async function Ticker() {
  const [latest, offers, t] = await Promise.all([
    getProducts({ sort: "newest", limit: LATEST_COUNT }).catch(() => null),
    getOffers().catch(() => null),
    getT(),
  ]);

  const items: Item[] = [];

  const latestOffers = [...(offers?.items ?? [])].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );
  for (const offer of latestOffers) {
    items.push({
      key: `offer-${offer.id}`,
      href: offerHref(offer),
      content: (
        <>
          <strong>{t("ticker.offer")}</strong> {offer.name}
        </>
      ),
    });
  }

  for (const product of latest?.items ?? []) {
    items.push({
      key: `product-${product.id}`,
      href: `/product/${product.slug}`,
      content: (
        <>
          <strong>{t("ticker.new")}</strong> <span dir="auto">{product.name}</span>
        </>
      ),
    });
  }

  if (items.length === 0) return null;

  const style = {
    "--ticker-duration": `${items.length * SECONDS_PER_ITEM}s`,
  } as CSSProperties;

  const renderItems = (copy: "a" | "b") =>
    items.map((item) => {
      const hidden = copy === "b";
      const inner = item.href ? (
        <Link href={item.href} tabIndex={hidden ? -1 : undefined}>
          {item.content}
        </Link>
      ) : (
        item.content
      );
      return (
        <li key={`${copy}-${item.key}`} className="ticker__item" aria-hidden={hidden || undefined}>
          {inner}
        </li>
      );
    });

  return (
    <div className="ticker-wrap store-home-ticker" style={style} role="region" aria-label={t("ticker.label")}>
      {/* Two identical copies make the loop seamless */}
      <ul className="ticker__track">
        {renderItems("a")}
        {renderItems("b")}
      </ul>
    </div>
  );
}
