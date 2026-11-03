"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";

// Large images on the backend can take longer than Next's image optimizer
// allows (a hard 7s upstream timeout), which makes it return an error.
// Stages: optimized → direct from the backend (no timeout, browser waits)
// → one delayed retry → placeholder.
type Stage = "optimized" | "direct" | "retry" | "failed";

const RETRY_DELAY_MS = 1500;

export default function SafeImage({
  skeleton = false,
  className,
  onLoad,
  ...props
}: ImageProps & {
  /** Show a shimmer while loading (for `fill` images inside a positioned box) */
  skeleton?: boolean;
}) {
  const [stage, setStage] = useState<Stage>(props.unoptimized ? "direct" : "optimized");
  const [loaded, setLoaded] = useState(false);
  const [retrySrc, setRetrySrc] = useState<string | null>(null);

  function handleError() {
    setLoaded(false);
    if (stage === "optimized") {
      setStage("direct");
    } else if (stage === "direct" && typeof props.src === "string") {
      // Give the backend a moment, then ask again bypassing any cached failure
      setTimeout(() => {
        const sep = (props.src as string).includes("?") ? "&" : "?";
        setRetrySrc(`${props.src}${sep}retry=${Date.now()}`);
        setStage("retry");
      }, RETRY_DELAY_MS);
    } else {
      setStage("failed");
    }
  }

  if (stage === "failed") {
    return (
      <span
        className={`safe-img__fallback ${className ?? ""}`}
        role={props.alt ? "img" : undefined}
        aria-label={props.alt || undefined}
      />
    );
  }

  return (
    <>
      {skeleton && !loaded && <span className="safe-img__skeleton" aria-hidden />}
      <Image
        {...props}
        key={stage}
        src={stage === "retry" && retrySrc ? retrySrc : props.src}
        unoptimized={stage !== "optimized"}
        className={`${className ?? ""} safe-img${loaded ? " safe-img--loaded" : ""}`}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={handleError}
      />
    </>
  );
}
