"use client";

import { useEffect, useState } from "react";
import {
  FacebookIcon,
  InstagramIcon,
  TelegramIcon,
  TikTokIcon,
  WhatsAppIcon,
  XIcon,
} from "@/components/icons";
import { siteUrl } from "@/lib/site";
import { useI18n } from "@/components/I18nProvider";

export default function ProductShare({
  name,
  storeName,
  path,
}: {
  name: string;
  storeName: string;
  /** Page path on this site, e.g. /store/x/product/y */
  path: string;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState<"instagram" | "tiktok" | "error" | null>(null);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(null), 4000);
    return () => clearTimeout(id);
  }, [copied]);

  const url = siteUrl(path);
  const text = `${name} — ${storeName}`;
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);
  const links = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
  };

  async function copyFor(network: "instagram" | "tiktok") {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(network);
    } catch {
      setCopied("error");
    }
  }

  return (
    <div className="pdp-share" aria-label={t("share.label")}>
      <span className="pdp-share__label">{t("share.label")}</span>
      <a
        className="pdp-share__btn"
        href={links.facebook}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("share.facebook")}
        title={t("share.facebook")}
      >
        <FacebookIcon size={18} />
      </a>
      <button
        type="button"
        className="pdp-share__btn"
        onClick={() => copyFor("instagram")}
        aria-label={t("share.instagram")}
        title={t("share.instagram")}
      >
        <InstagramIcon size={18} />
      </button>
      <a
        className="pdp-share__btn"
        href={links.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("share.whatsapp")}
        title={t("share.whatsapp")}
      >
        <WhatsAppIcon size={18} />
      </a>
      <a
        className="pdp-share__btn"
        href={links.telegram}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("share.telegram")}
        title={t("share.telegram")}
      >
        <TelegramIcon size={18} />
      </a>
      <button
        type="button"
        className="pdp-share__btn"
        onClick={() => copyFor("tiktok")}
        aria-label={t("share.tiktok")}
        title={t("share.tiktok")}
      >
        <TikTokIcon size={18} />
      </button>
      <a
        className="pdp-share__btn"
        href={links.twitter}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("share.x")}
        title={t("share.x")}
      >
        <XIcon size={16} />
      </a>
      {copied && (
        <p className="pdp-share__note" role="status">
          {copied === "instagram"
            ? t("share.copiedInstagram")
            : copied === "tiktok"
              ? t("share.copiedTiktok")
              : t("share.copyFailed")}
        </p>
      )}
    </div>
  );
}
