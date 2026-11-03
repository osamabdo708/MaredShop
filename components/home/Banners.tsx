import type { Banner } from "@/lib/api";
import SafeImage from "@/components/SafeImage";
import OffersSlider from "./OffersSlider";
import { getT } from "@/lib/i18n/server";

// Only the backend's storage is set up for next/image; anything else loads directly
function isOptimizable(url: string) {
  return url.startsWith("https://appback.mared.site/storage/v1/object/public/");
}

function BannerMedia({ banner, sizes }: { banner: Banner; sizes: string }) {
  if (banner.type === "video") {
    return (
      <video
        className="banner__media"
        src={banner.url}
        muted
        autoPlay
        loop
        playsInline
        preload="metadata"
      />
    );
  }
  return (
    <SafeImage
      src={banner.url}
      alt=""
      fill
      skeleton
      unoptimized={!isOptimizable(banner.url)}
      sizes={sizes}
      className="banner__media"
    />
  );
}

const byPosition = (a: Banner, b: Banner) => a.position - b.position;

// Banner slider (after the latest products)
export async function BannerSlider({ banners }: { banners: Banner[] }) {
  const slides = banners.filter((b) => b.placement === "slider").sort(byPosition);
  if (slides.length === 0) return null;
  const t = await getT();

  return (
    <section className="home-section banner-section" aria-label={t("home.featuredBanners")}>
      <div className="container">
        <OffersSlider>
          {slides.map((banner) => (
            <div key={`${banner.placement}-${banner.position}`} className="banner banner--slide">
              <BannerMedia banner={banner} sizes="(max-width: 1440px) 100vw, 1408px" />
            </div>
          ))}
        </OffersSlider>
      </div>
    </section>
  );
}

// Two banners side by side (right then left in RTL)
export function InlineBanners({ banners }: { banners: Banner[] }) {
  const items = banners
    .filter((b) => b.placement === "inline")
    .sort((a, b) => {
      // Right comes first in RTL; fall back to position when side is missing
      const order = (x: Banner) => (x.side === "right" ? 0 : x.side === "left" ? 1 : 2);
      return order(a) - order(b) || byPosition(a, b);
    })
    .slice(0, 2);
  if (items.length === 0) return null;

  return (
    <section className="home-section banner-section">
      <div className={`container banner-pair${items.length === 1 ? " banner-pair--single" : ""}`}>
        {items.map((banner) => (
          <div key={`${banner.placement}-${banner.position}`} className="banner banner--inline">
            <BannerMedia banner={banner} sizes="(max-width: 760px) 100vw, 704px" />
          </div>
        ))}
      </div>
    </section>
  );
}

// Wide banner right before the footer
export function BottomBanner({ banners }: { banners: Banner[] }) {
  const banner = banners.filter((b) => b.placement === "bottom").sort(byPosition)[0];
  if (!banner) return null;

  return (
    <section className="home-section banner-section">
      <div className="container">
        <div className="banner banner--bottom">
          <BannerMedia banner={banner} sizes="(max-width: 1440px) 100vw, 1408px" />
        </div>
      </div>
    </section>
  );
}
