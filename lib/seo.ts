import type { Metadata } from "next";
import type { Store } from "./api";
import { SITE_URL, siteUrl } from "./site";
import type { Locale } from "./i18n/messages";

export const OG_LOCALE = "ar_AR";

// One line of plain text, cut at a word boundary for meta descriptions
export function metaDescription(text: string | null | undefined, max = 160) {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean || undefined;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length)}…`;
}

// Full metadata for a page. Next replaces (not merges) a parent's openGraph
// and twitter objects, so every page sets all of their fields here.
// The page's own images come first (WhatsApp, Facebook, X… use the first one);
// the store logo is only a fallback.
export function pageMetadata({
  store,
  title,
  absoluteTitle,
  description,
  path,
  images,
  imageAlt,
  price,
  locale,
  noindex = false,
}: {
  store: Store;
  /** Page title without the store name (the layout template adds it) */
  title?: string;
  /** Full title used as is, without the template (home page) */
  absoluteTitle?: string;
  description?: string | null;
  path: string;
  /** The page's own pictures (product, offer, brand…), best first */
  images?: (string | null | undefined)[];
  imageAlt?: string;
  /** Shown by some apps under the link preview (products, bundles) */
  price?: { amount: number; currency?: string; inStock?: boolean };
  /** Language of the page, for the share preview */
  locale?: Locale;
  noindex?: boolean;
}): Metadata {
  const desc = metaDescription(description ?? store.description);
  const fullTitle = absoluteTitle ?? (title ? `${title} | ${store.name}` : store.name);
  const own = [...new Set((images ?? []).filter((url): url is string => Boolean(url)))];
  const list = own.length ? own : store.logo_url ? [store.logo_url] : [];
  const ogImages = list.slice(0, 4).map((url) => ({ url, alt: imageAlt ?? fullTitle }));

  return {
    title: title && !absoluteTitle ? title : { absolute: fullTitle },
    description: desc,
    alternates: { canonical: path },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      locale: locale === "en" ? "en_US" : OG_LOCALE,
      siteName: store.name,
      url: path,
      title: fullTitle,
      description: desc,
      images: ogImages,
    },
    twitter: {
      // Big preview for real page images; the small square card for the logo
      card: own.length ? "summary_large_image" : "summary",
      title: fullTitle,
      description: desc,
      images: ogImages.slice(0, 1),
    },
    other: price
      ? {
          "product:price:amount": String(price.amount),
          "product:price:currency": price.currency ?? "ILS",
          ...(price.inStock != null && {
            "product:availability": price.inStock ? "in stock" : "out of stock",
          }),
        }
      : undefined,
  };
}

// schema.org breadcrumb from [name, path] pairs
export function breadcrumbJsonLd(items: [name: string, path: string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: siteUrl(path),
    })),
  };
}

// The store as an organization, referenced from other structured data
export function storeJsonLd(store: Store) {
  const sameAs = Object.values(store.channels?.social ?? {})
    .map((s) => s?.url)
    .filter((url): url is string => Boolean(url));

  return {
    "@type": "OnlineStore",
    "@id": `${SITE_URL}/#store`,
    name: store.name,
    url: SITE_URL,
    logo: store.logo_url ?? undefined,
    image: store.logo_url ?? undefined,
    description: store.description ?? undefined,
    email: store.email ?? undefined,
    address:
      store.address || store.country
        ? {
            "@type": "PostalAddress",
            streetAddress: store.address ?? undefined,
            addressCountry: store.country?.code ?? undefined,
          }
        : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  };
}
