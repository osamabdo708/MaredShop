import type { Banner } from "./api";
import { buildShopHref } from "./shop-href";
import { SITE_URL } from "./site";
import { offerPath, productPath, storePath } from "./paths";

export type BannerDestination = {
  href: string;
  external: boolean;
};

const KNOWN_PATHS = new Set(["offers", "product", "products", "shop"]);

export function bannerDestination(banner: Banner, storeSlug: string): BannerDestination | null {
  const base = storePath(storeSlug);
  const type = (banner.link?.type ?? "none").toLowerCase();
  const id = banner.link?.id?.trim() || null;
  const url = banner.link?.url?.trim() || banner.href?.trim() || null;

  switch (type) {
    case "product":
      return id ? { href: productPath(storeSlug, id), external: false } : null;
    case "offer":
      return id ? { href: offerPath(storeSlug, id), external: false } : null;
    case "category":
      return id ? { href: buildShopHref({}, { category_id: id }, base), external: false } : null;
    case "brand":
      return id ? { href: buildShopHref({}, { brand_id: id }, base), external: false } : null;
    case "url":
      return url ? toDestination(url, storeSlug) : null;
    case "none":
      return null;
    default:
      return url ? toDestination(url, storeSlug) : null;
  }
}

function toDestination(url: string, storeSlug: string): BannerDestination | null {
  if (url.startsWith("/")) return { href: url, external: false };

  try {
    const parsed = new URL(url);
    const site = new URL(SITE_URL);
    if (parsed.origin === site.origin) {
      return { href: `${parsed.pathname}${parsed.search}${parsed.hash}`, external: false };
    }
    return mapMaredStorefront(parsed, storeSlug) ?? { href: url, external: true };
  } catch {
    return { href: url, external: false };
  }
}

// Backend hrefs point at the generic Mared app, e.g. /{slug}/offers/{id}
function mapMaredStorefront(parsed: URL, storeSlug: string): BannerDestination | null {
  const parts = parsed.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  const rest =
    parts[0] === storeSlug || (parts[0] != null && !KNOWN_PATHS.has(parts[0]))
      ? parts.slice(1)
      : parts;

  if (rest[0] === "offers" && rest[1]) {
    return { href: offerPath(storeSlug, rest[1]), external: false };
  }
  if (rest[0] === "product" && rest[1]) {
    return { href: productPath(storeSlug, rest[1]), external: false };
  }
  if (rest[0] === "products" || rest[0] === "shop") {
    const brand = parsed.searchParams.get("brand") || parsed.searchParams.get("brand_id");
    const category = parsed.searchParams.get("cat") || parsed.searchParams.get("category_id");
    return {
      href: buildShopHref(
        {},
        {
          brand_id: brand || undefined,
          category_id: category || undefined,
        },
        storePath(storeSlug),
      ),
      external: false,
    };
  }
  return null;
}
