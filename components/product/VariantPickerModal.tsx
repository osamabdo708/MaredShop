"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { ProductDetail } from "@/lib/api";
import { loadProductDetail } from "@/app/store/[store]/product/actions";
import { productPath } from "@/lib/paths";
import StoreScopeProvider, { type StoreScope } from "@/components/StoreScope";
import SafeImage from "@/components/SafeImage";
import ProductPurchase, { type Channels } from "./ProductPurchase";
import { useVariantSelection } from "./useVariantSelection";
import { useI18n } from "@/components/I18nProvider";

// Details already fetched in this visit, so reopening the popup is instant
const cache = new Map<string, Promise<ProductDetail | null>>();

function fetchDetail(storeSlug: string, slug: string) {
  const key = `${storeSlug}/${slug}`;
  let promise = cache.get(key);
  if (!promise) {
    promise = loadProductDetail(storeSlug, slug);
    // Don't keep failures around, so "retry" really retries
    promise.catch(() => cache.delete(key));
    cache.set(key, promise);
  }
  return promise;
}

// Popup for choosing a variant from a product card
export default function VariantPickerModal({
  store,
  slug,
  name,
  channels,
  onClose,
}: {
  /** The product's store — the popup adds to the cart for this store */
  store: StoreScope;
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
    fetchDetail(store.slug, slug)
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
  }, [store.slug, slug, attempt]);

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
          <StoreScopeProvider store={store}>
            <PickerBody product={product} storeSlug={store.slug} channels={channels} onClose={onClose} />
          </StoreScopeProvider>
        )}
      </div>
    </div>,
    document.body,
  );
}

function PickerBody({
  product,
  storeSlug,
  channels,
  onClose,
}: {
  product: ProductDetail;
  storeSlug: string;
  channels: Channels;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const selection = useVariantSelection(product);
  const image = selection.image ?? product.image_url;

  // The cart opens on add, so close the popup right away
  function handleAdded() {
    onClose();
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
        <Link href={productPath(storeSlug, product.slug)} className="picker__more">
          {t("product.viewDetails")}
        </Link>
      </div>
    </div>
  );
}
