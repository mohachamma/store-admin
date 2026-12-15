"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { scanFeedback } from "@/components/scan/CameraScanner";
import { ScanField } from "@/components/scan/ScanField";
import { lookupCodeAction } from "@/lib/scan-actions";

/** Scan the label of the piece being sold: its product opens with that color + size already chosen. */
export function ScanToSell({ date }: { date: string | null }) {
  const t = useTranslations("scan");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-1.5">
      <ScanField
        autoFocus={false}
        onCode={(code) => {
          setError(null);
          start(async () => {
            const r = await lookupCodeAction(code);
            if (!r.ok) return setError(t("linkError"));
            if (!r.data) {
              scanFeedback(false);
              return setError(t("unknownSell", { code }));
            }
            const u = new URLSearchParams({ product: r.data.productId, variant: r.data.variantId });
            if (date) u.set("date", date);
            router.push(`/store-sales?${u}`);
          });
        }}
      />
      {pending ? <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> {t("looking")}</p> : null}
      {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
