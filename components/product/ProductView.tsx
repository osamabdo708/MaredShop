"use client";

import { useEffect, useMemo, useState } from "react";
import type { ProductDetail } from "@/lib/api";
import SafeImage from "@/components/SafeImage";
import ProductPurchase, { type Channels } from "./ProductPurchase";
import WholesaleSection from "./WholesaleSection";
import { useVariantSelection } from "./useVariantSelection";
import { useI18n } from "@/components/I18nProvider";

export default function ProductView({
  product,
  channels,
  header,
  details,
}: {
  product: ProductDetail;
  channels: Channels;
  /** Server-rendered brand / name / rating */
  header: React.ReactNode;
  /** Server-rendered description etc. */
  details: React.ReactNode;
}) {
  const { t } = useI18n();
  const selection = useVariantSelection(product);

  // Gallery: product images plus any variant images, without duplicates
  const images = useMemo(() => {
    const list = [
      ...(product.gallery_images.length ? product.gallery_images : [product.image_url]),
      ...product.variants.map((v) => v.image_url),
    ].filter((url): url is string => Boolean(url));
    return [...new Set(list)];
  }, [product]);

  const [activeImage, setActiveImage] = useState(() => images[0] ?? null);

  // Show the chosen variant's picture
  useEffect(() => {
    if (selection.image) setActiveImage(selection.image);
  }, [selection.image]);

  return (
    <div className="pdp">
      {/* Gallery */}
      <div className="pdp__gallery">
        <div className="pdp__main-image">
          {activeImage ? (
            <SafeImage
              key={activeImage}
              src={activeImage}
              alt={product.name}
              fill
              skeleton
              priority
              sizes="(max-width: 900px) 100vw, 640px"
              className="pdp__img"
            />
          ) : (
            <span className="safe-img__fallback" aria-hidden />
          )}
          {selection.onSale && !selection.range && (
            <span className="badge badge--sale pdp__badge">-{selection.percentOff}%</span>
          )}
        </div>

        {images.length > 1 && (
          <div className="pdp__thumbs">
            {images.map((url) => (
              <button
                key={url}
                type="button"
                className={`pdp__thumb${url === activeImage ? " pdp__thumb--active" : ""}`}
                onClick={() => setActiveImage(url)}
                aria-label={t("product.viewImage")}
              >
                <SafeImage src={url} alt="" fill sizes="80px" className="pdp__thumb-img" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Info & purchase */}
      <div className="pdp__info">
        {header}
        <ProductPurchase product={product} selection={selection} channels={channels} allowNotify />
        <WholesaleSection product={product} selection={selection} />
        {details}
      </div>
    </div>
  );
}
