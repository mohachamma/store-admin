import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { getPublicBrand } from "@/lib/brand";

/** Lets the owner add the dashboard to the phone's home screen (needed on iPhone for notifications). */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { name, iconUrl } = await getPublicBrand();
  return {
    name: `${name} ${brand.adminTag}`,
    short_name: name,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: brand.colors.paper,
    theme_color: brand.colors.paper,
    icons: iconUrl
      ? [{ src: iconUrl, sizes: "any", purpose: "any" }]
      : [{ src: "/icon-default.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
