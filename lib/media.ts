import type { CSSProperties } from "react";

export type MediaKind = "image" | "video";
export type MediaRatio = "1:1" | "2:3" | "3:2";

export type StoreMedia = {
  url: string;
  type: MediaKind;
  ratio: MediaRatio;
};

export type MediaSource = {
  image_url?: string | null;
  media_url?: string | null;
  media_type?: string | null;
  media_ratio?: string | null;
  media?: {
    url?: string | null;
    type?: string | null;
    ratio?: string | null;
  } | null;
};

const RATIOS = new Set<MediaRatio>(["1:1", "2:3", "3:2"]);

export function isOptimizable(url: string) {
  return url.startsWith("https://appback.mared.site/storage/v1/object/public/");
}

export function resolveMedia(source: MediaSource): StoreMedia | null {
  const url = source.media?.url || source.media_url || source.image_url || null;
  if (!url) return null;
  return {
    url,
    type: asKind(source.media?.type || source.media_type) ?? inferKind(url),
    ratio: asRatio(source.media?.ratio || source.media_ratio),
  };
}

export function previewImageUrl(source: MediaSource): string | null {
  const media = resolveMedia(source);
  return media?.type === "image" ? media.url : null;
}

export function cssAspectRatio(ratio?: string | null): string {
  return asRatio(ratio).replace(":", " / ");
}

export function mediaRatioStyle(ratio?: string | null): CSSProperties {
  return { ["--offer-ratio"]: cssAspectRatio(ratio) } as CSSProperties;
}

function asKind(value?: string | null): MediaKind | null {
  return value === "image" || value === "video" ? value : null;
}

function asRatio(value?: string | null): MediaRatio {
  return value && RATIOS.has(value as MediaRatio) ? (value as MediaRatio) : "1:1";
}

function inferKind(url: string): MediaKind {
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) ? "video" : "image";
}
