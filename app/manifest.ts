import type { MetadataRoute } from "next";
import { getStore } from "@/lib/api";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const store = await getStore();
  const icon = store.logo_url ?? store.favicon_url;

  return {
    name: store.name,
    short_name: store.name,
    description: store.description ?? undefined,
    start_url: "/",
    display: "standalone",
    dir: "rtl",
    lang: "ar",
    background_color: "#fdfaf7",
    theme_color: store.primary_color ?? "#c45c7a",
    icons: icon ? [{ src: icon, sizes: "any" }] : [],
  };
}
