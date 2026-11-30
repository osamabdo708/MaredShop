import Link from "next/link";
import type { Banner } from "@/lib/api";
import SafeImage from "@/components/SafeImage";
import { bannerDestination } from "@/lib/banner-href";

function isOptimizable(url: string) {
  return url.startsWith("https://appback.mared.site/storage/v1/object/public/");
}

export function BannerMedia({
  banner,
  sizes,
  fill = true,
}: {
  banner: Banner;
  sizes: string;
  fill?: boolean;
}) {
  if (banner.type === "video") {
    return (
      <video
        className="banner__media"
        src={banner.url}
        muted
        autoPlay
        loop
        playsInline
        preload="metadata"
      />
    );
  }

  if (fill) {
    return (
      <SafeImage
        src={banner.url}
        alt=""
        fill
        skeleton
        unoptimized={!isOptimizable(banner.url)}
        sizes={sizes}
        className="banner__media"
      />
    );
  }

  return (
    <SafeImage
      src={banner.url}
      alt=""
      width={900}
      height={1200}
      unoptimized={!isOptimizable(banner.url)}
      sizes={sizes}
      className="banner__media banner__media--intrinsic"
    />
  );
}

export function BannerFrame({
  banner,
  className,
  sizes,
  fill = true,
  label,
  onNavigate,
  storeSlug,
}: {
  banner: Banner;
  storeSlug: string;
  className: string;
  sizes: string;
  fill?: boolean;
  label?: string;
  onNavigate?: () => void;
}) {
  const dest = bannerDestination(banner, storeSlug);
  const media = <BannerMedia banner={banner} sizes={sizes} fill={fill} />;
  if (!dest) {
    return <div className={className}>{media}</div>;
  }

  const cls = `${className} banner--link`;
  if (dest.external) {
    return (
      <a
        href={dest.href}
        className={cls}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        onClick={onNavigate}
      >
        {media}
      </a>
    );
  }

  return (
    <Link href={dest.href} className={cls} aria-label={label} onClick={onNavigate}>
      {media}
    </Link>
  );
}
