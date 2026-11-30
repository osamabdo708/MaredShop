import Link from "next/link";
import type { Brand } from "@/lib/api";
import { buildShopHref, type ShopParams } from "@/lib/shop-href";
import SafeImage from "@/components/SafeImage";
import { getT } from "@/lib/i18n/server";

export default async function BrandFilter({
  brands,
  params,
  total,
  base,
}: {
  brands: Brand[];
  params: ShopParams;
  base: string;
  /** Number of products matching the current filters */
  total: number;
}) {
  const visible = brands.filter((b) => b.product_count > 0);
  if (visible.length === 0) return null;
  const t = await getT();

  return (
    <section className="brand-filter" aria-label={t("shop.brands")}>
      <div className="brand-filter__head">
        <h2 className="brand-filter__title">{t("shop.brands")}</h2>
        {params.brand_id && (
          <Link
            href={buildShopHref(params, { brand_id: undefined }, base)}
            className="brand-filter__clear"
          >
            {t("shop.allBrands")}
          </Link>
        )}
        <span className="brand-filter__total">{t("common.products", { n: total })}</span>
      </div>

      <div className="brand-filter__list">
        {visible.map((brand) => {
          const active = brand.id === params.brand_id;
          return (
            <Link
              key={brand.id}
              // Clicking the selected brand again clears it
              href={buildShopHref(params, {
                brand_id: active ? undefined : brand.id,
              }, base)}
              className={`brand-filter__item${active ? " brand-filter__item--active" : ""}`}
              aria-current={active ? "true" : undefined}
              title={brand.name}
            >
              <span className="brand-filter__logo">
                {brand.logo_url ? (
                  <SafeImage
                    src={brand.logo_url}
                    alt={brand.name}
                    width={64}
                    height={64}
                    className="brand-filter__img"
                  />
                ) : (
                  <span className="brand-filter__initial">{brand.name.charAt(0)}</span>
                )}
              </span>
              <span className="brand-filter__name" dir="auto">
                {brand.name}
              </span>
              <span className="brand-filter__count">
                {t("common.products", { n: brand.product_count })}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
