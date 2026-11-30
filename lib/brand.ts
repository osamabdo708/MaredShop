// The marketplace itself (not a vendor store)
export const BRAND = {
  /** English / default name */
  name: "MaredShop",
  nameAr: "ماردشوب",
  nameHe: "מארדשופ",
  logo: "/mared-logo-v2.png",
  /** Mobile app links (set in .env); without one the badge shows but isn't a link */
  appStoreUrl: process.env.NEXT_PUBLIC_APP_STORE_URL || "",
  playStoreUrl: process.env.NEXT_PUBLIC_PLAY_STORE_URL || "",
  /** Colours taken from the lamp logo */
  primary: "#5b4ddb",
  secondary: "#8a3fd1",
  descriptionAr: "سوق إلكتروني يجمع أفضل المتاجر في مكان واحد — تسوّق من عدة متاجر بسلة واحدة.",
  descriptionEn: "One marketplace for the best stores — shop from many stores with a single cart.",
  descriptionHe: "שוק מקוון שמאגד את החנויות הטובות במקום אחד — קונים מהרבה חנויות בסל אחד.",
} as const;

/** The marketplace's name in the page language */
export function brandName(locale?: string | null) {
  return locale === "en" ? BRAND.name : locale === "he" ? BRAND.nameHe : BRAND.nameAr;
}

/** The marketplace's one-line description in the page language */
export function brandDescription(locale?: string | null) {
  return locale === "en" ? BRAND.descriptionEn : locale === "he" ? BRAND.descriptionHe : BRAND.descriptionAr;
}
