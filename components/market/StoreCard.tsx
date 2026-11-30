import Link from "next/link";
import Image from "next/image";
import { getStore, type MarketStore } from "@/lib/api";
import { previewText } from "@/lib/format";
import { storePath } from "@/lib/paths";
import SafeImage from "@/components/SafeImage";
import { CheckCircleIcon, LocationIcon, StoreIcon } from "@/components/icons";
import { getT } from "@/lib/i18n/server";

// The store's banner (its hero image or video), if it has one
async function storeBanner(store: MarketStore) {
  if (store.hero_background !== undefined) return store.hero_background;
  return getStore(store.slug)
    .then((s) => s?.hero_background ?? null)
    .catch(() => null);
}

export default async function StoreCard({ store }: { store: MarketStore }) {
  const [t, banner] = await Promise.all([getT(), storeBanner(store)]);
  const description = previewText(store.description, 110);
  const location = [store.address, store.country?.name].filter(Boolean).join(" · ");

  return (
    <Link href={storePath(store.slug)} className="store-card">
      <span className={`store-card__cover${banner ? " store-card__cover--media" : ""}`} aria-hidden>
        {banner?.type === "video" && (
          <video
            className="store-card__banner"
            src={banner.url}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
        )}
        {banner?.type === "image" && (
          <Image src={banner.url} alt="" fill sizes="(max-width: 600px) 100vw, 360px" className="store-card__banner" />
        )}
      </span>
      <span className="store-card__logo">
        {store.logo_url ? (
          <SafeImage src={store.logo_url} alt="" width={84} height={84} className="store-card__img" />
        ) : (
          <StoreIcon size={34} />
        )}
      </span>
      <span className="store-card__body">
        {/* Aligned with the page direction (right in Arabic) even for Latin names */}
        <span className="store-card__name">
          <bdi>{store.name}</bdi>
          <CheckCircleIcon size={18} className="store-card__check" />
        </span>
        {description && (
          <span className="store-card__desc" dir="auto">
            {description}
          </span>
        )}
        {location && (
          <span className="store-card__meta">
            <LocationIcon size={14} />
            {location}
          </span>
        )}
      </span>
      <span className="store-card__cta">
        {t("stores.visit")}
        <span aria-hidden className="dir-arrow">
          ←
        </span>
      </span>
    </Link>
  );
}
