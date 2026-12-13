"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// Last-resort screen when the whole dashboard crashes (translations may not be loaded here, so it shows ar + fr).
// The error goes to Sentry (src/lib/sentry-privacy.ts).
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center", background: "#1b1714", color: "#f5efe9" }}>
        <div style={{ display: "grid", gap: 12, padding: 16 }}>
          <p style={{ margin: 0 }}>حدث خطأ غير متوقع</p>
          <p style={{ margin: 0 }} dir="ltr">Une erreur est survenue</p>
          <button type="button" onClick={reset} style={{ justifySelf: "center", border: 0, borderRadius: 999, background: "#f97316", color: "#fff", padding: "10px 22px", cursor: "pointer" }}>
            ↻
          </button>
        </div>
      </body>
    </html>
  );
}
