import Image from "next/image";
import Link from "next/link";
import type { Store } from "@/lib/api";
import { SparklesIcon } from "./icons";
import StoreFeatures from "./StoreFeatures";
import { getT } from "@/lib/i18n/server";

export default async function Hero({ store }: { store: Store }) {
  const t = await getT();
  const bg = store.hero_background;
  const descriptionLines = (store.description ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <section className="hero">
      {bg?.type === "video" && (
        <video
          className="hero__media"
          src={bg.url}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        />
      )}
      {bg?.type === "image" && (
        <Image
          src={bg.url}
          alt=""
          fill
          priority
          sizes="100vw"
          className="hero__media"
        />
      )}
      <div className="hero__overlay" />

      <div className="container hero__content">
        <h1 className="hero__title">{store.name}</h1>

        {descriptionLines.length > 0 && (
          <div className="hero__description">
            {descriptionLines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        )}

        <span className="hero__ai">
          <SparklesIcon size={18} className="hero__ai-icon" />
          {t("hero.ai")}
        </span>

        <StoreFeatures store={store} onMedia />

        <Link href="/shop" className="btn btn--primary btn--lg">
          {t("common.shopNow")}
        </Link>
      </div>

      <a href="#explore" className="hero__scroll" aria-label={t("hero.scroll")}>
        <span />
      </a>
    </section>
  );
}
