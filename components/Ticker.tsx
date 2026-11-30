import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { getCatalog } from "@/lib/api";
import { productPath } from "@/lib/paths";
import { getT } from "@/lib/i18n/server";

const LATEST_COUNT = 8;
const SECONDS_PER_ITEM = 6;

type Item = { key: string; content: ReactNode; href?: string };

// Scrolling announcement bar: the newest products from every store
export default async function Ticker() {
  const [latest, t] = await Promise.all([
    getCatalog({ sort: "newest", limit: LATEST_COUNT }).catch(() => null),
    getT(),
  ]);

  const items: Item[] = [
    { key: "welcome", content: <strong>{t("ticker.welcome")}</strong>, href: "/stores" },
  ];

  for (const product of latest?.items ?? []) {
    items.push({
      key: `product-${product.id}`,
      href: productPath(product.store.slug, product.slug),
      content: (
        <>
          <strong>{t("ticker.new")}</strong> <span dir="auto">{product.name}</span>
          <span className="ticker__store"> · {product.store.name}</span>
        </>
      ),
    });
  }

  const style = {
    "--ticker-duration": `${Math.max(items.length, 3) * SECONDS_PER_ITEM}s`,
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
