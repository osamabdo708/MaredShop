import Link from "next/link";
import JsonLd from "./JsonLd";
import { siteUrl } from "@/lib/site";
import { getT } from "@/lib/i18n/server";

/** Set to true to show the breadcrumb on every page again */
const SHOW_BREADCRUMB = true;

export type Crumb = { label: string; href?: string };

// One breadcrumb for the whole site, shown at the top of each page header:
// "Home", then the trail; the last item is the current page.
// `tone="light"` is for dark banners (offer pages).
export default async function Breadcrumb({
  items,
  tone = "default",
  className,
}: {
  /** Trail after "Home" — the last item is the current page */
  items: Crumb[];
  tone?: "default" | "light";
  className?: string;
}) {
  const t = await getT();
  const last = items.length - 1;

  // Structured data for search results, built from the same trail
  const ld = (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [{ label: t("nav.home"), href: "/" }, ...items].map((item, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: item.label,
          ...(item.href ? { item: siteUrl(item.href) } : {}),
        })),
      }}
    />
  );

  // Hidden: search engines still get the trail from the structured data
  if (!SHOW_BREADCRUMB) return ld;

  return (
    <>
    {ld}
    <nav
      className={["crumbs", tone === "light" ? "crumbs--light" : "", className].filter(Boolean).join(" ")}
      aria-label={t("nav.breadcrumb")}
    >
      <ol className="crumbs__list">
        <li className="crumbs__item">
          <Link href="/" className="crumbs__link">
            {t("nav.home")}
          </Link>
        </li>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="crumbs__item">
            <span aria-hidden className="crumb-sep" />
            {i === last || !item.href ? (
              <span className="crumbs__current" aria-current={i === last ? "page" : undefined} dir="auto">
                {item.label}
              </span>
            ) : (
              <Link href={item.href} className="crumbs__link" dir="auto">
                {item.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
    </>
  );
}
