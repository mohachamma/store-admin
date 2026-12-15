"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { WhatsappMessages } from "@/lib/api/types";
import { saveWhatsappMessageAction } from "./actions";
import type { MessageKey } from "./keys";

const LANGS = ["ar", "fr", "en"] as const;

/** One WhatsApp message in the three languages. Placeholders like {name} {number} {total} {tracking} {link} are filled in automatically. */
export function WhatsappMessageForm({ messageKey, value }: { messageKey: MessageKey; value: WhatsappMessages[MessageKey] }) {
  const t = useTranslations("pagesAdmin");
  const [state, action, pending] = useActionState(saveWhatsappMessageAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="key" value={messageKey} />
      {LANGS.map((l) => (
        <label key={l} className="block space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground">{l === "ar" ? "العربية" : l === "fr" ? "Français" : "English"}</span>
          <textarea
            name={l}
            rows={4}
            maxLength={700}
            dir={l === "ar" ? "rtl" : "ltr"}
            defaultValue={value[l]}
            className="w-full rounded-xl border border-transparent bg-secondary px-4 py-3 text-sm outline-none transition focus-visible:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/15"
          />
        </label>
      ))}
      {messageKey !== "backInStock" ? <p className="text-xs text-muted-foreground">{t("wa.placeholders")}</p> : null}
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-emerald-400 light:text-emerald-700">{t("saved")}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : null} {t("save")}</Button>
    </form>
  );
}
