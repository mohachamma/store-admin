"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Languages } from "lucide-react";
import { Input } from "@/components/ui/input";
import { translateClothing } from "@/lib/clothing-terms";
import type { I18n } from "@/lib/api/types";

const LANGS = [
  { key: "ar", label: "AR", dir: "rtl" },
  { key: "fr", label: "FR", dir: "ltr" },
  { key: "en", label: "EN", dir: "ltr" },
] as const;

type Status = "idle" | "filled" | "unknown";

/**
 * Like <I18nFields>, for clothing names: typing the Arabic name fills French and English with the
 * clothing-store term ("أحذية رجالية" → "Chaussures homme" / "Men's shoes"). A field the owner typed
 * himself is never overwritten; only an empty field or the last automatic value is replaced.
 */
export function AutoI18nFields({
  name,
  label,
  defaults,
  required = false,
  hint,
}: {
  name: string;
  label: string;
  defaults?: Partial<I18n>;
  required?: boolean;
  hint?: string;
}) {
  const t = useTranslations("form");
  const fr = useRef<HTMLInputElement>(null);
  const en = useRef<HTMLInputElement>(null);
  const auto = useRef<{ fr: string; en: string }>({ fr: "", en: "" });
  const [status, setStatus] = useState<Status>("idle");

  const onArabic = (value: string) => {
    const found = value.trim() ? translateClothing(value) : null;
    for (const [key, ref] of [["fr", fr], ["en", en]] as const) {
      const input = ref.current;
      if (!input) continue;
      const current = input.value.trim();
      if (current && current !== auto.current[key]) continue; // typed by the owner: keep it
      const next = found?.[key] ?? "";
      input.value = next;
      auto.current[key] = next;
    }
    setStatus(!value.trim() ? "idle" : found ? "filled" : "unknown");
  };

  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold text-foreground/80">{label}</legend>
      {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
      <div className="space-y-2">
        {LANGS.map((l) => (
          <div key={l.key} className="flex items-center gap-2">
            <span className="w-7 shrink-0 text-center text-[10px] font-bold text-muted-foreground">{l.label}</span>
            <Input
              ref={l.key === "fr" ? fr : l.key === "en" ? en : undefined}
              name={`${name}.${l.key}`}
              dir={l.dir}
              defaultValue={defaults?.[l.key] ?? ""}
              required={required && l.key === "ar"}
              aria-label={`${label} (${l.label})`}
              onChange={l.key === "ar" ? (e) => onArabic(e.target.value) : undefined}
            />
          </div>
        ))}
      </div>
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground" aria-live="polite">
        <Languages className="size-3.5 shrink-0" aria-hidden />
        {status === "filled" ? t("autoTranslated") : status === "unknown" ? t("autoUnknown") : t("autoHint")}
      </p>
    </fieldset>
  );
}
