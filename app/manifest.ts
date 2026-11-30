import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.nameAr,
    short_name: BRAND.nameAr,
    description: BRAND.descriptionAr,
    start_url: "/",
    display: "standalone",
    dir: "rtl",
    lang: "ar",
    background_color: "#f7f6fd",
    theme_color: BRAND.primary,
    icons: [{ src: BRAND.logo, sizes: "512x512", type: "image/png" }],
  };
}
