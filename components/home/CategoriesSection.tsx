import Link from "next/link";
import type { CategoryNode } from "@/lib/api";
import { buildShopHref } from "@/lib/shop-href";
import SafeImage from "@/components/SafeImage";
import SectionHeader from "./SectionHeader";
import { getT } from "@/lib/i18n/server";

export default async function CategoriesSection({ tree }: { tree: CategoryNode[] }) {
  const t = await getT();
  const categories = tree.filter(
    (c) => c.product_count > 0 || c.children.some((ch) => ch.product_count > 0),
  );
  if (categories.length === 0) return null;

  return (
    <section className="home-section">
      <div className="container">
        <SectionHeader title={t("home.categories")} href="/shop" linkLabel={t("common.allProducts")} />

        <div className="category-grid">
          {categories.map((category, i) => (
            <Link
              key={category.id}
              href={buildShopHref({}, { category_id: category.id })}
              className={`category-card${category.image_url ? " category-card--image" : ""}`}
              // Alternate the brand colours on cards without an image
              data-tone={i % 2 === 0 ? "primary" : "secondary"}
            >
              {category.image_url && (
                <SafeImage
                  src={category.image_url}
                  alt=""
                  fill
                  skeleton
                  sizes="(max-width: 600px) 100vw, 50vw"
                  className="category-card__img"
                />
              )}
              <div className="category-card__body">
                <h3 className="category-card__name">{category.name}</h3>
                {category.description && (
                  <p className="category-card__desc">{category.description}</p>
                )}
                <span className="category-card__meta">
                  {t("common.products", { n: category.product_count })}
                  <span className="category-card__arrow dir-arrow" aria-hidden>
                    ←
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
