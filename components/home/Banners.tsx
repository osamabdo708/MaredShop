import type { Banner } from "@/lib/api";
import OffersSlider from "./OffersSlider";
import { BannerFrame } from "./BannerFrame";
import { getT } from "@/lib/i18n/server";

const byPosition = (a: Banner, b: Banner) => a.position - b.position;

// Banner slider (after the latest products)
export async function BannerSlider({ banners, storeSlug }: { banners: Banner[]; storeSlug: string }) {
  const slides = banners.filter((b) => b.placement === "slider").sort(byPosition);
  if (slides.length === 0) return null;
  const t = await getT();

  return (
    <section className="home-section banner-section" aria-label={t("home.featuredBanners")}>
      <div className="container">
        <OffersSlider>
          {slides.map((banner) => (
            <BannerFrame
              key={`${banner.placement}-${banner.position}`}
              banner={banner}
              storeSlug={storeSlug}
              className="banner banner--slide"
              sizes="(max-width: 1440px) 100vw, 1408px"
              label={t("home.bannerLink")}
            />
          ))}
        </OffersSlider>
      </div>
    </section>
  );
}

// Two banners side by side (right then left in RTL)
export async function InlineBanners({ banners, storeSlug }: { banners: Banner[]; storeSlug: string }) {
  const items = banners
    .filter((b) => b.placement === "inline")
    .sort((a, b) => {
      // Right comes first in RTL; fall back to position when side is missing
      const order = (x: Banner) => (x.side === "right" ? 0 : x.side === "left" ? 1 : 2);
      return order(a) - order(b) || byPosition(a, b);
    })
    .slice(0, 2);
  if (items.length === 0) return null;
  const t = await getT();

  return (
    <section className="home-section banner-section">
      <div className={`container banner-pair${items.length === 1 ? " banner-pair--single" : ""}`}>
        {items.map((banner) => (
          <BannerFrame
            key={`${banner.placement}-${banner.position}`}
            banner={banner}
            storeSlug={storeSlug}
            className="banner banner--inline"
            sizes="(max-width: 760px) 100vw, 704px"
            label={t("home.bannerLink")}
          />
        ))}
      </div>
    </section>
  );
}

// Wide banner right before the footer
export async function BottomBanner({ banners, storeSlug }: { banners: Banner[]; storeSlug: string }) {
  const banner = banners.filter((b) => b.placement === "bottom").sort(byPosition)[0];
  if (!banner) return null;
  const t = await getT();

  return (
    <section className="home-section banner-section">
      <div className="container">
        <BannerFrame
          banner={banner}
          storeSlug={storeSlug}
          className="banner banner--bottom"
          sizes="(max-width: 1440px) 100vw, 1408px"
          label={t("home.bannerLink")}
        />
      </div>
    </section>
  );
}

export function popupBanner(banners: Banner[]) {
  return banners.filter((b) => b.placement === "popup").sort(byPosition)[0] ?? null;
}
