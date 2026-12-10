import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Images are resized in the browser before upload (≈100–300 KB); a look with a few color photos fits.
  // Vercel refuses request bodies over 4.5 MB, so stay under it.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Old addresses (bookmarks, links) go to the new structure.
  async redirects() {
    return [
      { source: "/content", destination: "/storefront/home", permanent: false },
      { source: "/offers", destination: "/storefront/offers", permanent: false },
      { source: "/pages", destination: "/storefront/pages", permanent: false },
      { source: "/shipping", destination: "/settings/shipping", permanent: false },
    ];
  },
  // The dashboard must never appear in search engines.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
  images: { remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }] },
};

export default createNextIntlPlugin()(nextConfig);
