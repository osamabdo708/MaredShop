import { siteUrl } from "@/lib/site";

// Deep links that pre-fill the order / notify message, matching the Mared storefront.
export function stripTelegramHandle(value?: string | null) {
  return String(value || "")
    .replace(/^@/, "")
    .trim();
}

export function telegramOrderUrl(username?: string | null, text?: string | null) {
  const handle = stripTelegramHandle(username);
  if (!handle) return null;
  const message = String(text || "");
  // Prefer text-only: some Telegram clients put this in the composer.
  // Do not add start= — that auto-sends /start and drops the template.
  const qs = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://t.me/${handle}${qs}`;
}

export function whatsappSendUrl(phone?: string | null, text?: string | null) {
  const digits = String(phone || "").replace(/[^\d]/g, "");
  if (!digits) return null;
  const message = String(text || "");
  const qs = message ? `&text=${encodeURIComponent(message)}` : "";
  return `https://api.whatsapp.com/send?phone=${digits}${qs}`;
}

export function productNotifyUrl(product: { id: string; url?: string | null }) {
  const fromApi = String(product.url || "").trim();
  if (fromApi.includes("/product/")) return fromApi;
  return siteUrl(`/product/${product.id}`);
}

export const STOCK_NOTIFY_TRIGGER = "أعلمني عند توفر المنتج";

export function buildStockNotifyMessage(opts: {
  productName: string;
  productUrl: string;
  variantLabel?: string | null;
}) {
  const lines = [STOCK_NOTIFY_TRIGGER, `📦 ${opts.productName}`];
  if (opts.variantLabel) lines.push(`🎨 الخيارات: ${opts.variantLabel}`);
  lines.push(`🔗 ${opts.productUrl}`);
  return lines.join("\n");
}
