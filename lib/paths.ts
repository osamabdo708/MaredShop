// URLs of a vendor store inside the marketplace: /store/{slug}/...
export function storePath(storeSlug: string, path = "") {
  const rest = path && !path.startsWith("/") ? `/${path}` : path;
  return `/store/${encodeURIComponent(storeSlug)}${rest === "/" ? "" : rest}`;
}

export function productPath(storeSlug: string, productSlug: string) {
  return storePath(storeSlug, `/product/${encodeURIComponent(productSlug)}`);
}

export function offerPath(storeSlug: string, offerId: string) {
  return storePath(storeSlug, `/offers/${encodeURIComponent(offerId)}`);
}
