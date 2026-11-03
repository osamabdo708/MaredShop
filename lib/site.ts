// Public address of this storefront, used for links in order messages and SEO
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://qaf-perfum.shop").replace(/\/+$/, "");

export function siteUrl(path = "/") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
