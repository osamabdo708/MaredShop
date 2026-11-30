import type { Product } from "@/lib/api";
import { buildShopHref } from "@/lib/shop-href";
import ProductCard from "@/components/ProductCard";
import SectionHeader from "./SectionHeader";
import ProductRail from "./ProductRail";

export default function ProductSection({
  title,
  subtitle,
  href,
  products,
  base,
  tinted = false,
}: {
  title: string;
  subtitle?: string;
  href: string;
  products: Product[];
  /** Store path for brand links; leave out on marketplace rails */
  base?: string;
  tinted?: boolean;
}) {
  if (products.length === 0) return null;

  return (
    <section className={`home-section${tinted ? " home-section--tinted" : ""}`}>
      <div className="container">
        <SectionHeader title={title} subtitle={subtitle} href={href} />
        <ProductRail>
          {products.map((product) => (
            <div key={product.id} className="rail__item">
              <ProductCard
                product={product}
                brandHref={
                  product.brand && base != null
                    ? buildShopHref({}, { brand_id: product.brand.id }, base)
                    : null
                }
              />
            </div>
          ))}
        </ProductRail>
      </div>
    </section>
  );
}
