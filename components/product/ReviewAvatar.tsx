"use client";

import { useState } from "react";

// Reviewer avatars can come from any host (e.g. Instagram), so they skip
// next/image. Falls back to the initial if the link is broken or expired.
export default function ReviewAvatar({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="review__avatar">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="review__avatar-img"
          onError={() => setFailed(true)}
        />
      ) : (
        name.charAt(0)
      )}
    </span>
  );
}
