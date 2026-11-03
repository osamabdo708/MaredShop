import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle (.next/standalone) for the Docker image
  output: "standalone",
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "appback.mared.site",
        pathname: "/storage/v1/object/public/**",
      },
    ],
    // Product image filenames are unique, so optimized copies can be kept
    // for a long time — the slow first fetch from the backend happens once.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  experimental: {
    // Time allowed to resize large images (default 7s). The upstream download
    // limit is fixed in Next; SafeImage falls back to the direct URL for that.
    imgOptTimeoutInSeconds: 20,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
