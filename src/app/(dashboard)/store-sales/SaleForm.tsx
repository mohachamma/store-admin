"use client";

import { Check, Loader2, Store } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import type { FormState } from "@/components/form/FormSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recordStoreSaleAction } from "./actions";

type V = { variantId: string; color: string; size: string; stock: number; price: number };

/** One product found by the search: pick its color + size, how many, the price, the time, then "Sold in the shop". */
export function SaleForm({
  variants,
  date,
  defaultTime,
  colorLabels,
  initialVariant,
  onRecorded,
}: {
  variants: V[];
  date: string;
  defaultTime: string;
  colorLabels: Record<string, string>;
  initialVariant?: string;
  /** Called once the sale is saved (the window closes itself). */
  onRecorded?: () => void;
}) {
  const t = useTranslations("storeSales");
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev: FormState, form: FormData) => {
    const next = await recordStoreSaleAction(prev, form);
    if (next.ok) onRecorded?.();
    return next;
  }, {});
  const first = variants.find((v) => v.stock > 0) ?? variants[0]!;
  const [vid, setVid] = useState(variants.some((x) => x.variantId === initialVariant) ? initialVariant! : first.variantId);
  const v = variants.find((x) => x.variantId === vid) ?? first;
  const label = (x: V) => [x.color ? (colorLabels[x.color] ?? x.color) : null, x.size || null].filter(Boolean).join(" · ") || "—";
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="date" value={date} />
      <label className="block space-y-1">
        <span className="text-xs text-muted-foreground">{t("variant")}</span>
        <select name="variantId" value={vid} onChange={(e) => setVid(e.target.value)} className="h-11 w-full rounded-xl bg-secondary px-3 text-sm">
          {variants.map((x) => (
            <option key={x.variantId} value={x.variantId} disabled={x.stock === 0}>
              {label(x)} — {x.stock === 0 ? t("soldOut") : t("left", { count: x.stock })}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-2">
        <label className="min-w-0 space-y-1">
          <span className="text-xs text-muted-foreground">{t("quantity")}</span>
          <Input key={`q-${vid}`} name="quantity" type="number" inputMode="numeric" min={1} max={Math.max(1, v.stock)} defaultValue={1} dir="ltr" />
        </label>
        <label className="min-w-0 space-y-1">
          <span className="text-xs text-muted-foreground">{t("unitPrice")}</span>
          <Input key={`p-${vid}`} name="unitPrice" type="number" inputMode="numeric" min={0} defaultValue={v.price} dir="ltr" />
        </label>
        <label className="min-w-0 space-y-1">
          <span className="text-xs text-muted-foreground">{t("time")}</span>
          <Input name="time" type="time" defaultValue={defaultTime} dir="ltr" />
        </label>
      </div>
      <Input name="note" maxLength={200} placeholder={t("notePlaceholder")} />
      {state.error ? <p className="text-sm text-red-400">{state.error}</p> : null}
      <Button type="submit" disabled={pending || v.stock === 0} className="w-full">
        {pending ? <Loader2 className="animate-spin" /> : state.ok ? <Check /> : <Store />}
        {state.ok && !pending ? t("recorded") : t("submit")}
      </Button>
    </form>
  );
}
