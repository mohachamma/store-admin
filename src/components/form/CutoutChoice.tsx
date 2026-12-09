"use client";

import { useTranslations } from "next-intl";
import type { CutoutEngine } from "@/lib/remove-background";
import { cn } from "@/lib/utils";

/**
 * "Remove the background" tick box + "Fast / Precise" choice, shared by every image upload of the dashboard.
 * Fast = MODNet (people only, works on a phone); Precise = BiRefNet (any object, keeps bags and fine edges; computer).
 */
export function CutoutChoice({
  enabled,
  engine,
  disabled,
  onChange,
}: {
  enabled: boolean;
  engine: CutoutEngine;
  disabled?: boolean;
  onChange: (enabled: boolean, engine: CutoutEngine) => void;
}) {
  const t = useTranslations("form");
  return (
    <div className="space-y-2">
      <label className="flex cursor-pointer items-start gap-2 text-xs text-foreground/80">
        <input type="checkbox" className="mt-0.5 size-4 accent-[var(--ink)]" checked={enabled} disabled={disabled} onChange={(e) => onChange(e.target.checked, engine)} />
        <span>
          {t("cutout")}
          <span className="block text-[11px] text-muted-foreground">{t("cutoutHint")}</span>
        </span>
      </label>
      {enabled ? (
        <div role="radiogroup" aria-label={t("cutoutEngine")} className="flex flex-wrap gap-2 ps-6">
          {(["fast", "precise"] as const).map((e) => (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={engine === e}
              disabled={disabled}
              onClick={() => engine !== e && onChange(true, e)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-start text-[11px] transition",
                engine === e ? "border-ink bg-ink/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="block font-semibold">{t(e === "fast" ? "cutoutFast" : "cutoutPrecise")}</span>
              <span className="block text-[10px] opacity-80">{t(e === "fast" ? "cutoutFastHint" : "cutoutPreciseHint")}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
