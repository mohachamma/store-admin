"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Languages } from "lucide-react";
import { Input } from "@/components/ui/input";
import { learnedFrom, termKey, translateClothing, type Learned } from "@/lib/clothing-terms";
import { learnTermAction, termsAction } from "@/lib/term-actions";
import type { I18n } from "@/lib/api/types";

const LANGS = [
  { key: "ar", label: "AR", dir: "rtl" },
  { key: "fr", label: "FR", dir: "ltr" },
  { key: "en", label: "EN", dir: "ltr" },
] as const;

type Status = "idle" | "filled" | "unknown" | "learn";

// The learned translations, loaded once per page the first time an Arabic name field is used.
let learned: Learned = new Map();
let loading: Promise<void> | null = null;
const loadLearned = () =>
  (loading ??= termsAction().then((terms) => {
    learned = learnedFrom(terms);
  }));

/**
 * Like <I18nFields>, for clothing names: typing the Arabic name fills French and English with the
 * clothing-store term ("أحذية رجالية" → "Chaussures homme" / "Men's shoes") or with a translation
 * the owner taught earlier. A field the owner typed himself is never overwritten. When the owner
 * types or corrects the French / English and saves, that translation is remembered for everyone.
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
  const ar = useRef<HTMLInputElement>(null);
  const fr = useRef<HTMLInputElement>(null);
  const en = useRef<HTMLInputElement>(null);
  /** What the translator proposed for the current Arabic text. */
  const auto = useRef<{ fr: string; en: string }>({ fr: "", en: "" });
  /** The owner typed in French or English since the page opened. */
  const touched = useRef(false);
  const [status, setStatus] = useState<Status>("idle");

  const value = (r: React.RefObject<HTMLInputElement | null>) => r.current?.value.trim() ?? "";
  const differs = () => value(fr) !== auto.current.fr || value(en) !== auto.current.en;
  const shouldLearn = () => touched.current && /[\u0600-\u06FF]/.test(value(ar)) && (value(fr) !== "" || value(en) !== "") && differs();

  const translate = () => {
    const text = value(ar);
    const found = text ? translateClothing(text, learned) : null;
    for (const [key, ref] of [["fr", fr], ["en", en]] as const) {
      const input = ref.current;
      if (!input) continue;
      const current = input.value.trim();
      if (current && current !== auto.current[key]) continue; // typed by the owner: keep it
      input.value = found?.[key] ?? "";
    }
    auto.current = { fr: found?.fr ?? "", en: found?.en ?? "" };
    setStatus(!text ? "idle" : shouldLearn() ? "learn" : found ? "filled" : "unknown");
  };

  const onArabic = () => {
    translate();
    // The first time: translate again once the learned names are here.
    if (!loading) void loadLearned().then(translate);
  };

  const onOther = () => {
    touched.current = true;
    if (value(ar)) setStatus(shouldLearn() ? "learn" : auto.current.fr || auto.current.en ? "filled" : "unknown");
  };

  // Saving the form also teaches the translation (in the background; it never blocks the save).
  useEffect(() => {
    const form = ar.current?.form;
    if (!form) return;
    const onSubmit = () => {
      if (!shouldLearn()) return;
      const term = { ar: value(ar), fr: value(fr), en: value(en) };
      learned.set(termKey(term.ar), { fr: term.fr, en: term.en });
      auto.current = { fr: term.fr, en: term.en };
      touched.current = false;
      void learnTermAction(term);
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
    // The refs and helpers read the inputs at submit time; nothing to re-subscribe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold text-foreground/80">{label}</legend>
      {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
      <div className="space-y-2">
        {LANGS.map((l) => (
          <div key={l.key} className="flex items-center gap-2">
            <span className="w-7 shrink-0 text-center text-[10px] font-bold text-muted-foreground">{l.label}</span>
            <Input
              ref={l.key === "ar" ? ar : l.key === "fr" ? fr : en}
              name={`${name}.${l.key}`}
              dir={l.dir}
              defaultValue={defaults?.[l.key] ?? ""}
              required={required && l.key === "ar"}
              aria-label={`${label} (${l.label})`}
              onFocus={l.key === "ar" ? () => void loadLearned() : undefined}
              onChange={l.key === "ar" ? onArabic : onOther}
            />
          </div>
        ))}
      </div>
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground" aria-live="polite">
        <Languages className="size-3.5 shrink-0" aria-hidden />
        {status === "filled" ? t("autoTranslated") : status === "unknown" ? t("autoUnknown") : status === "learn" ? t("autoLearn") : t("autoHint")}
      </p>
    </fieldset>
  );
}
