import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Tajawal } from "next/font/google";
import { BRAND, brandDescription, brandName } from "@/lib/brand";
import { SITE_URL } from "@/lib/site";
import { OG_LOCALE } from "@/lib/seo";
import CartProvider from "@/components/cart/CartProvider";
import CartDrawer from "@/components/cart/CartDrawer";
import FloatingActions from "@/components/FloatingActions";
import PageLoader from "@/components/PageLoader";
import I18nProvider from "@/components/I18nProvider";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import { getLocale } from "@/lib/i18n/server";
import { dirOf } from "@/lib/i18n/messages";
import "./globals.css";

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "700", "800"],
  variable: "--font-tajawal",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const description = brandDescription(locale);
  const name = brandName(locale);

  // Defaults for every page; each page sets its own canonical and social tags
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: name, template: `%s | ${name}` },
    description,
    applicationName: name,
    creator: name,
    publisher: name,
    formatDetection: { telephone: false, email: false, address: false },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    },
    icons: { icon: BRAND.logo, apple: BRAND.logo },
    // Set these in .env to verify the site in Google Search Console / Bing
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
        ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
        : undefined,
    },
    openGraph: {
      type: "website",
      locale: OG_LOCALE,
      siteName: name,
      title: name,
      description,
      images: [BRAND.logo],
    },
    twitter: {
      card: "summary",
      title: name,
      description,
      images: [BRAND.logo],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: BRAND.primary,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();

  return (
    <html lang={locale} dir={dirOf(locale)}>
      <body className={tajawal.variable}>
        <I18nProvider locale={locale}>
          <CartProvider>
            <Header />
            {children}
            <SiteFooter />
            <CartDrawer />
            <FloatingActions marketplace />
            <Suspense fallback={null}>
              <PageLoader logoUrl={BRAND.logo} storeName={brandName(locale)} />
            </Suspense>
          </CartProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
