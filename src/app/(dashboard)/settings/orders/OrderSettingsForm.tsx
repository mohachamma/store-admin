"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { saveOrderSettingsAction } from "./actions";

const CHOICES = [6, 12, 24, 48, 72] as const;

/** Delay in hours (1 to 720) with one-tap choices. */
export function OrderSettingsForm({ hours }: { hours: number }) {
  const t = useTranslations("orderSettings");
  const [state, action, pending] = useActionState(saveOrderSettingsAction, {});
  const [value, setValue] = useState(String(hours));
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= 1 && n <= 720;
  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm font-semibold">{t("label")}</span>
        <div className="flex items-center gap-2">
          <input
            name="pendingHours"
            type="number"
            inputMode="numeric"
            min={1}
            max={720}
            step={1}
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-28 rounded-xl border border-transparent bg-secondary px-4 py-2.5 text-sm outline-none transition focus-visible:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/15"
            dir="ltr"
          />
          <span className="text-sm text-muted-foreground">{t("hours")}</span>
        </div>
        <span className="block text-xs text-muted-foreground">
          {valid ? (n >= 24 && n % 24 === 0 ? t("inDays", { days: n / 24 }) : t("inHours", { hours: n })) : t("range")}
        </span>
      </label>
      <div className="flex flex-wrap gap-2">
        {CHOICES.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => setValue(String(h))}
            aria-pressed={n === h}
            className={`rounded-full border px-3 py-1.5 text-xs transition ${n === h ? "border-ink bg-ink/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
          >
            {h >= 24 ? t("days", { days: h / 24 }) : t("hoursShort", { hours: h })}
          </button>
        ))}
      </div>
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-emerald-400 light:text-emerald-700">{t("saved")}</p> : null}
      <Button type="submit" disabled={pending || !valid}>{pending ? <Loader2 className="animate-spin" /> : null} {t("save")}</Button>
    </form>
  );
}
