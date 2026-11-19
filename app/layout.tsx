import { Suspense, type CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { Tajawal } from "next/font/google";
import { getOffers, getStore, type Offer } from "@/lib/api";
import { isOfferRunning, offerProductIds } from "@/lib/offers";
import { SITE_URL } from "@/lib/site";
import { OG_LOCALE, metaDescription } from "@/lib/seo";
import CartProvider from "@/components/cart/CartProvider";
import CartDrawer from "@/components/cart/CartDrawer";
import FloatingActions from "@/components/FloatingActions";
import PageLoader from "@/components/PageLoader";
import I18nProvider from "@/components/I18nProvider";
import { getLocale } from "@/lib/i18n/server";
import { dirOf } from "@/lib/i18n/messages";
import OfferProductsProvider from "@/components/offers/OfferProductsProvider";
import "./globals.css";

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "700", "800"],
  variable: "--font-tajawal",
});

export async function generateMetadata(): Promise<Metadata> {
  const store = await getStore();
  const description = metaDescription(store.description);

  // Defaults for every page; each page sets its own canonical and social tags
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: store.name, template: `%s | ${store.name}` },
    description,
    applicationName: store.name,
    creator: store.name,
    publisher: store.name,
    formatDetection: { telephone: false, email: false, address: false },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    },
    icons: store.favicon_url
      ? { icon: store.favicon_url, apple: store.logo_url ?? store.favicon_url }
      : undefined,
    openGraph: {
      type: "website",
      locale: OG_LOCALE,
      siteName: store.name,
      title: store.name,
      description,
      images: store.logo_url ? [store.logo_url] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: store.name,
      description,
      images: store.logo_url ? [store.logo_url] : undefined,
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const store = await getStore();
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: store.primary_color ?? "#c45c7a",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [store, offers, locale] = await Promise.all([
    getStore(),
    getOffers()
      .then((o) => o.items)
      .catch(() => [] as Offer[]),
    getLocale(),
  ]);

  // What the running offers cover, for the offer badge on product cards
  const running = offers.filter((o) => isOfferRunning(o));
  const offerProducts = [...new Set(running.flatMap(offerProductIds))];
  const offerCategories = [...new Set(running.flatMap((o) => o.category_ids))];

  const channels = {
    whatsapp: store.channels?.buy_now?.whatsapp ?? null,
    telegram: store.channels?.buy_now?.telegram ?? null,
  };

  const themeVars = {
    ...(store.primary_color && { "--primary": store.primary_color }),
    ...(store.secondary_color && { "--secondary": store.secondary_color }),
  } as CSSProperties;

  return (
    <html lang={locale} dir={dirOf(locale)}>
      <body className={tajawal.variable} style={themeVars}>
        <I18nProvider locale={locale}>
          <CartProvider offers={running}>
            <OfferProductsProvider productIds={offerProducts} categoryIds={offerCategories}>
              {children}
            </OfferProductsProvider>
            <CartDrawer />
            <FloatingActions channels={channels} />
            <Suspense fallback={null}>
              <PageLoader logoUrl={store.logo_url} storeName={store.name} />
            </Suspense>
          </CartProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
