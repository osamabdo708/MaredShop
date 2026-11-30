"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/api";
import { buildShopHref, type ShopParams } from "@/lib/shop-href";
import { loadMoreCatalog, loadMoreProducts } from "@/app/store/[store]/shop/actions";
import ProductCard from "@/components/ProductCard";
import { useI18n } from "@/components/I18nProvider";

// Shop grid that loads the next page when the user scrolls near the end.
// Remount it (via `key`) whenever the filters change.
export default function InfiniteProducts({
  initialItems,
  initialPage,
  initialHasMore,
  total,
  params,
  storeSlug,
  base,
}: {
  initialItems: Product[];
  initialPage: number;
  initialHasMore: boolean;
  total: number;
  params: ShopParams;
  /** A store's shop; the marketplace catalog when left out */
  storeSlug?: string;
  /** Store path for brand links */
  base?: string;
}) {
  const { t } = useI18n();
  const [items, setItems] = useState(initialItems);
  const [page, setPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    setFailed(false);

    try {
      const next = storeSlug
        ? await loadMoreProducts(storeSlug, params, page + 1)
        : await loadMoreCatalog(params, page + 1);
      setItems((prev) => {
        // Skip anything already shown (the list can shift between requests)
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...next.items.filter((p) => !seen.has(p.id))];
      });
      setPage(next.pagination.page);
      setHasMore(next.pagination.has_more);
    } catch (err) {
      console.error(err);
      setFailed(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [hasMore, page, params, storeSlug]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || failed) return;

    // Start loading a bit before the end comes into view
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, hasMore, failed]);

  return (
    <>
      <div className="product-grid">
        {items.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            brandHref={
              product.brand && base != null
                ? buildShopHref(params, { brand_id: product.brand.id }, base)
                : null
            }
          />
        ))}
      </div>

      <div ref={sentinelRef} className="load-more" aria-live="polite">
        {loading && (
          <span className="load-more__spinner" role="status" aria-label={t("shop.loadingMore")} />
        )}
        {failed && (
          <button type="button" className="btn btn--outline" onClick={loadMore}>
            {t("shop.loadMoreError")}
          </button>
        )}
        {!hasMore && items.length > 0 && (
          <p className="load-more__end">
            {t("shop.allShown", { n: total })}
          </p>
        )}
      </div>
    </>
  );
}
