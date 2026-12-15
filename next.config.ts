import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  // Do not announce the framework in every response.
  poweredByHeader: false,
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
          // Security headers: never framed (clickjacking), no MIME guessing, no plugins, no <base> hijack,
          // no camera/microphone/location for any page, HTTPS only.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
  images: { remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }] },
};

// Sentry: source maps are uploaded only when SENTRY_AUTH_TOKEN is set (readable stack traces); otherwise nothing changes.
export default withSentryConfig(createNextIntlPlugin()(nextConfig), {
  org: "elbessstore",
  project: "store-admin",
  sentryUrl: "https://de.sentry.io",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  telemetry: false,
});
