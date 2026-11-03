"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { ProductDetail } from "@/lib/api";
import { loadProductDetail } from "@/app/product/actions";
import SafeImage from "@/components/SafeImage";
import ProductPurchase, { type Channels } from "./ProductPurchase";
import { useVariantSelection } from "./useVariantSelection";
import { useI18n } from "@/components/I18nProvider";

// Details already fetched in this visit, so reopening the popup is instant
const cache = new Map<string, Promise<ProductDetail | null>>();

function fetchDetail(slug: string) {
  let promise = cache.get(slug);
  if (!promise) {
    promise = loadProductDetail(slug);
    // Don't keep failures around, so "retry" really retries
    promise.catch(() => cache.delete(slug));
    cache.set(slug, promise);
  }
  return promise;
}

// Popup for choosing a variant from a product card
export default function VariantPickerModal({
  slug,
  name,
  channels,
  onClose,
}: {
  slug: string;
  name: string;
  channels: Channels;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    fetchDetail(slug)
      .then((data) => {
        if (!active) return;
        setProduct(data);
        setStatus(data ? "ready" : "error");
      })
      .catch((err) => {
        console.error(err);
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [slug, attempt]);

  // Close on Escape and keep the page behind from scrolling
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return createPortal(
    <div className="modal" onClick={onClose}>
      <div
        className="modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-label={name}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="modal__close" onClick={onClose} aria-label={t("common.close")}>
          ×
        </button>

        {status === "loading" && (
          <div className="modal__state">
            <span className="load-more__spinner" role="status" aria-label={t("common.loading")} />
          </div>
        )}

        {status === "error" && (
          <div className="modal__state">
            <p>{t("product.optionsError")}</p>
            <button type="button" className="btn btn--outline" onClick={() => setAttempt((n) => n + 1)}>
              {t("common.retry")}
            </button>
          </div>
        )}

        {status === "ready" && product && (
          <PickerBody product={product} channels={channels} onClose={onClose} />
        )}
      </div>
    </div>,
    document.body,
  );
}

function PickerBody({
  product,
  channels,
  onClose,
}: {
  product: ProductDetail;
  channels: Channels;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const selection = useVariantSelection(product);
  const image = selection.image ?? product.image_url;

  // Close shortly after adding, so the "added" state is seen
  function handleAdded() {
    setTimeout(onClose, 900);
  }

  return (
    <div className="picker">
      <div className="picker__media">
        {image ? (
          <SafeImage key={image} src={image} alt={product.name} fill skeleton sizes="200px" className="picker__img" />
        ) : (
          <span className="safe-img__fallback" aria-hidden />
        )}
      </div>

      <div className="picker__info">
        <h2 className="picker__name" dir="auto">
          {product.name}
        </h2>
        <ProductPurchase
          product={product}
          selection={selection}
          channels={channels}
          onAdded={handleAdded}
        />
        <Link href={`/product/${product.slug}`} className="picker__more">
          {t("product.viewDetails")}
        </Link>
      </div>
    </div>
  );
}
