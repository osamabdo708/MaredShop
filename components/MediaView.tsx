import type { StoreMedia } from "@/lib/media";
import { isOptimizable } from "@/lib/media";
import SafeImage from "@/components/SafeImage";

export default function MediaView({
  media,
  alt,
  className,
  sizes,
  priority,
}: {
  media: StoreMedia;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (media.type === "video") {
    return (
      <video
        className={`media-fill ${className ?? ""}`.trim()}
        src={media.url}
        muted
        autoPlay
        loop
        playsInline
        preload="metadata"
        aria-label={alt || undefined}
      />
    );
  }

  return (
    <SafeImage
      src={media.url}
      alt={alt}
      fill
      skeleton
      priority={priority}
      unoptimized={!isOptimizable(media.url)}
      sizes={sizes}
      className={className}
    />
  );
}
