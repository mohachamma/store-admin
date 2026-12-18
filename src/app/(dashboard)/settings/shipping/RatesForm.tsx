"use client";

import { Check, Download, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { AdminDelivery, RatesTarget } from "@/lib/api/types";
import { importRatesAction, setAutoRatesAction, type ImportState } from "./delivery-actions";

/** Takes the delivery prices from the company in use (once now, or every night) instead of typing 58 wilayas by hand. */
export function RatesForm({ delivery, canCosts }: { delivery: AdminDelivery; canCosts: boolean }) {
  const t = useTranslations("rates");
  const active = delivery.providers.find((p) => p.id === delivery.provider);
  const available = delivery.ratesFrom.includes(delivery.provider);
  const targets: RatesTarget[] = canCosts ? ["fees", "costs", "both"] : ["fees"];
  const [target, setTarget] = useState<RatesTarget>(canCosts ? "both" : "fees");
  const [result, setResult] = useState<ImportState>(null);
  const [pending, start] = useTransition();
  const [auto, setAuto] = useState(delivery.autoRates);
  const [autoState, setAutoState] = useState<"idle" | "saved" | "error">("idle");
  const [autoPending, startAuto] = useTransition();

  if (!available) {
    const withPrices = delivery.providers.filter((p) => delivery.ratesFrom.includes(p.id)).map((p) => p.name);
    return <p className="text-sm text-muted-foreground">{withPrices.length ? t("chooseCompany", { names: withPrices.join(", ") }) : t("none")}</p>;
  }
  const label = (v: "off" | RatesTarget) => t(`target.${v}`);
  return (
    <div className="space-y-4">
      <p className="text-sm">{t("from", { name: active?.name ?? delivery.provider })}</p>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-xs font-semibold">{t("where")}</legend>
        {targets.map((v) => (
          <label key={v} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 text-sm has-[:checked]:border-ink">
            <input type="radio" name="target" checked={target === v} onChange={() => { setTarget(v); setResult(null); }} className="mt-0.5 size-4 accent-ink" />
            <span>
              <span className="block font-medium">{label(v)}</span>
              <span className="block text-xs text-muted-foreground">{t(`targetHint.${v}`)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <Button type="button" disabled={pending} onClick={() => start(async () => setResult(await importRatesAction(target)))}>
        {pending ? <Loader2 className="animate-spin" /> : <Download />} {t("import")}
      </Button>
      {result?.ok ? (
        <div role="status" className="space-y-1 text-sm text-emerald-400 light:text-emerald-700">
          <p className="flex items-center gap-1"><Check className="size-4" /> {t("done", { count: result.updated })}</p>
          {result.missing.length ? <p className="text-xs text-muted-foreground">{t("missing", { codes: result.missing.join(", ") })}</p> : null}
        </div>
      ) : null}
      {result && !result.ok ? <p role="alert" className="text-sm text-destructive">{t(`errors.${result.error}`)}</p> : null}

      <div className="space-y-2 border-t border-border pt-4">
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t("autoTitle")}</span>
          <span className="block text-xs text-muted-foreground">{t("autoHint")}</span>
          <select
            value={auto}
            onChange={(e) => { setAuto(e.target.value as typeof auto); setAutoState("idle"); }}
            className="mt-1 h-10 w-full rounded-xl border border-border bg-transparent px-3 text-sm"
          >
            {(["off", ...targets] as const).map((v) => <option key={v} value={v}>{v === "off" ? t("autoOff") : label(v)}</option>)}
          </select>
        </label>
        <Button type="button" variant="outline" disabled={autoPending || auto === delivery.autoRates} onClick={() => startAuto(async () => setAutoState((await setAutoRatesAction(auto)) ? "saved" : "error"))}>
          {autoPending ? <Loader2 className="animate-spin" /> : autoState === "saved" ? <Check /> : null} {autoState === "saved" ? t("saved") : t("save")}
        </Button>
        {autoState === "error" ? <p role="alert" className="text-sm text-destructive">{t("errors.failed")}</p> : null}
      </div>
    </div>
  );
}
