"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

/** The product catalog feed addresses (one per language) to paste into Meta Commerce Manager, Google Merchant Center or TikTok. */
export function FeedLinks({ base }: { base: string }) {
  const t = useTranslations("feeds");
  const [copied, setCopied] = useState<string | null>(null);
  const links = (["fr", "ar", "en"] as const).map((l) => ({ l, url: `${base}/feeds/products.xml?locale=${l}` }));
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* the link stays selectable */
    }
  };
  return (
    <section className="space-y-4 rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-[var(--shadow-card)] backdrop-blur-xl">
      <div>
        <h2 className="font-display text-xl font-medium">{t("title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <ul className="space-y-2">
        {links.map(({ l, url }) => (
          <li key={l} className="flex items-center gap-2 rounded-xl bg-secondary p-2">
            <span className="w-16 shrink-0 text-xs font-semibold">{t(`lang.${l}`)}</span>
            <code dir="ltr" className="min-w-0 flex-1 truncate text-xs select-all">{url}</code>
            <button type="button" onClick={() => copy(url)} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold" aria-label={t("copy")}>
              {copied === url ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied === url ? t("copied") : t("copy")}
            </button>
          </li>
        ))}
      </ul>
      <ol className="list-decimal space-y-1 ps-5 text-sm text-muted-foreground">
        <li>{t("steps.meta")}</li>
        <li>{t("steps.google")}</li>
        <li>{t("steps.tiktok")}</li>
      </ol>
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </section>
  );
}
