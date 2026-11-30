"use client";

import type { ProductDetail } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { productTiers } from "@/lib/wholesale";
import { useCart } from "@/components/cart/CartProvider";
import { useProductStore } from "@/components/StoreScope";
import { BagIcon } from "@/components/icons";
import { useI18n } from "@/components/I18nProvider";
import type { VariantSelection } from "./useVariantSelection";

// Built-in wholesale prices for a product, in their own section: one card per
// quantity break, each with a button that puts exactly that quantity in the cart.
export default function WholesaleSection({
  product,
  selection,
}: {
  product: ProductDetail;
  selection: VariantSelection;
}) {
  const { t } = useI18n();
  const { items, addItem } = useCart();
  const store = useProductStore(product);
  if (!product.has_wholesale) return null;

  const { hasVariants, variant, selected, finalPrice, price, label, inStock, stock } = selection;
  const tiers = productTiers(product, hasVariants ? variant : null);
  if (tiers.length === 0) return null;

  const needsVariant = hasVariants && !variant;
  const lineId = variant ? `${product.id}:${variant.id}` : product.id;
  const inCart = items.find((i) => i.id === lineId && !i.isGift)?.quantity ?? 0;
  const best = tiers[tiers.length - 1];
  const bestOff = finalPrice > best.unit_price ? Math.round((1 - best.unit_price / finalPrice) * 100) : 0;

  function addTier(qty: number) {
    if (!store || needsVariant || !inStock) return;
    const selected_variants: Record<string, string> = {};
    if (hasVariants) {
      product.options.forEach((option, i) => {
        const value = selected[i];
        if (value) selected_variants[option.name] = value;
      });
    }
    // Bring the line up to exactly this break (keeps a larger quantity as is)
    addItem(
      {
        id: lineId,
        productId: product.id,
        slug: product.slug,
        name: label ? `${product.name} (${label})` : product.name,
        price: finalPrice,
        listPrice: price,
        categoryId: product.category?.id ?? null,
        image_url: variant?.image_url ?? product.image_url,
        selected_variants: Object.keys(selected_variants).length ? selected_variants : undefined,
        storeSlug: store.slug,
        storeName: store.name,
        storeLogo: store.logo_url,
        wholesaleTiers: tiers,
      },
      Math.max(0, qty - inCart),
    );
  }

  return (
    <section className="wsale" aria-labelledby="wsale-title">
      <header className="wsale__head">
        <span className="wsale__icon" aria-hidden>
          📦
        </span>
        <div className="wsale__heading">
          <h2 id="wsale-title" className="wsale__title">
            {t("wholesale.title")}
          </h2>
          <p className="wsale__lead">{t("wholesale.lead")}</p>
        </div>
        {bestOff > 0 && <span className="wsale__best">{t("wholesale.upTo", { n: bestOff })}</span>}
      </header>

      <ul className="wsale__tiers">
        {tiers.map((tier, i) => {
          const saving = finalPrice > tier.unit_price ? finalPrice - tier.unit_price : 0;
          const off = saving > 0 ? Math.round((saving / finalPrice) * 100) : 0;
          const reached = inCart >= tier.qty && (i === tiers.length - 1 || inCart < tiers[i + 1].qty);
          const tooFew = !needsVariant && stock > 0 && stock < tier.qty;
          const disabled = needsVariant || !inStock || tooFew || !store;
          return (
            <li key={tier.qty} className={`wsale-tier${reached ? " wsale-tier--active" : ""}`}>
              <div className="wsale-tier__top">
                <span className="wsale-tier__qty">{t("wholesale.from", { n: tier.qty })}</span>
                {off > 0 && <span className="wsale-tier__off">-{off}%</span>}
              </div>
              <div className="wsale-tier__price">
                <strong>{formatPrice(tier.unit_price)}</strong>
                <span>{t("wholesale.perPiece")}</span>
              </div>
              {saving > 0 && <del className="wsale-tier__was">{formatPrice(finalPrice)}</del>}
              <div className="wsale-tier__total">
                <span>{t("wholesale.totalFor", { n: tier.qty })}</span>
                <strong>{formatPrice(tier.qty * tier.unit_price)}</strong>
              </div>
              <button
                type="button"
                className="wsale-tier__btn"
                onClick={() => addTier(tier.qty)}
                disabled={disabled}
                title={tooFew ? t("wholesale.notEnoughStock") : undefined}
              >
                <BagIcon size={18} />
                {reached
                  ? t("wholesale.inCart")
                  : needsVariant
                    ? t("product.chooseOptionsFirst")
                    : tooFew
                      ? t("wholesale.notEnoughStock")
                      : t("wholesale.addQty", { n: tier.qty })}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="wsale__note">{t("wholesale.note")}</p>
    </section>
  );
}
