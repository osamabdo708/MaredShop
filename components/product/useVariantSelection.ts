"use client";

import { useState } from "react";
import type { ProductDetail, ProductVariant } from "@/lib/api";

function variantValues(v: ProductVariant) {
  return [v.option1, v.option2, v.option3];
}

function matches(v: ProductVariant, selected: (string | null)[]) {
  const values = variantValues(v);
  return selected.every((value, i) => value == null || values[i] === value);
}

// Option choices for a product with variants. Nothing is selected at first;
// `variant` is set only once every option has a value.
export function useVariantSelection(product: ProductDetail) {
  const hasVariants = product.options.length > 0 && product.variants.length > 0;
  const [selected, setSelected] = useState<(string | null)[]>(() =>
    product.options.map(() => null),
  );

  const complete = selected.every((value) => value != null);
  const variant =
    hasVariants && complete ? (product.variants.find((v) => matches(v, selected)) ?? null) : null;

  function select(optionIndex: number, value: string) {
    let next = [...selected];
    next[optionIndex] = value;
    // If that combination doesn't exist, keep only the new choice
    if (!product.variants.some((v) => matches(v, next))) {
      next = product.options.map((_, i) => (i === optionIndex ? value : null));
    }
    setSelected(next);
  }

  // A value is unavailable when no in-stock variant has it together with
  // the other current choices
  function isAvailable(optionIndex: number, value: string) {
    const probe = [...selected];
    probe[optionIndex] = value;
    return product.variants.some((v) => v.in_stock && matches(v, probe));
  }

  // Image of the first variant matching the choices so far
  const image = selected.some((value) => value != null)
    ? (product.variants.find((v) => v.image_url && matches(v, selected))?.image_url ?? null)
    : null;

  const price = variant?.price ?? product.price;
  const sale = variant ? variant.sale_price : product.sale_price;
  const onSale = sale != null && sale < price;
  const finalPrice = onSale ? sale : price;
  const percentOff = onSale ? Math.round((1 - sale / price) * 100) : 0;
  // Before a variant is picked, show the price range if the variants differ
  const range =
    hasVariants && !variant && product.price_range && product.price_range.min !== product.price_range.max
      ? product.price_range
      : null;

  const inStock = variant ? variant.in_stock : product.in_stock;
  const stock = hasVariants ? (variant?.stock ?? 0) : product.stock;
  const sku = variant?.sku ?? product.sku;
  // Ordering needs a full choice when the product has variants
  const canBuy = inStock && (!hasVariants || variant != null);

  const label = hasVariants
    ? product.options
        .map((o, i) => (selected[i] ? `${o.name}: ${selected[i]}` : null))
        .filter(Boolean)
        .join("، ")
    : "";

  return {
    hasVariants,
    selected,
    select,
    isAvailable,
    variant,
    image,
    price,
    finalPrice,
    onSale,
    percentOff,
    range,
    inStock,
    stock,
    sku,
    canBuy,
    label,
  };
}

export type VariantSelection = ReturnType<typeof useVariantSelection>;
