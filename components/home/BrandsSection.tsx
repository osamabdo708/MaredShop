import type { CSSProperties } from "react";
import Link from "next/link";
import type { Brand } from "@/lib/api";
import { buildShopHref } from "@/lib/shop-href";
import SafeImage from "@/components/SafeImage";
import SectionHeader from "./SectionHeader";
import { getT } from "@/lib/i18n/server";

const SECONDS_PER_BRAND = 2.5;

function BrandCard({
  brand,
  countLabel,
  base,
  hidden = false,
}: {
  brand: Brand;
  base: string;
  countLabel: string;
  hidden?: boolean;
}) {
  return (
    <Link
      href={buildShopHref({}, { brand_id: brand.id }, base)}
      className="brand-card marquee__item"
      title={brand.name}
      // The duplicate copy is only there to make the loop seamless
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
    >
      <span className="brand-card__logo">
        {brand.logo_url ? (
          <SafeImage
            src={brand.logo_url}
            alt={hidden ? "" : brand.name}
            width={96}
            height={96}
            className="brand-card__img"
          />
        ) : (
          <span className="brand-card__initial">{brand.name.charAt(0)}</span>
        )}
      </span>
      <span className="brand-card__name" dir="auto">
        {brand.name}
      </span>
      <span className="brand-card__count">{countLabel}</span>
    </Link>
  );
}

export default async function BrandsSection({ brands, base }: { brands: Brand[]; base: string }) {
  const t = await getT();
  const visible = brands.filter((b) => b.product_count > 0);
  if (visible.length === 0) return null;

  const style = {
    "--marquee-duration": `${visible.length * SECONDS_PER_BRAND}s`,
  } as CSSProperties;

  return (
    <section className="home-section">
      <div className="container">
        <div className="brands-panel">
          <SectionHeader
            title={t("home.brands")}
            subtitle={t("home.brandsSubtitle", { n: visible.length })}
            href={buildShopHref({}, {}, base)}
            linkLabel={t("common.shopAll")}
          />

          {/* Continuous auto-scrolling strip, kept inside the page width; pauses on hover/focus */}
          <div className="marquee brands-panel__strip" style={style}>
            <div className="marquee__track">
              {visible.map((brand) => (
                <BrandCard
                  key={brand.id}
                  brand={brand}
                  base={base}
                  countLabel={t("common.products", { n: brand.product_count })}
                />
              ))}
              {visible.map((brand) => (
                <BrandCard
                  key={`dup-${brand.id}`}
                  brand={brand}
                  base={base}
                  countLabel={t("common.products", { n: brand.product_count })}
                  hidden
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
