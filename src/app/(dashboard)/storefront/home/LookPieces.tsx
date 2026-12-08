"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { formatDZD } from "@/lib/format";
import { colorName } from "@/lib/color-name";
import { ProductPicker } from "../../catalog/ProductPicker";

type Piece = { id: string; name: string; image: string | null; price: number | null };

/**
 * The pieces of a look (picked in order), the color each one is worn in, and the look's percent with a live
 * preview: pieces total → look price → saving. Posts `productIds`, `productColors` (same order) and `discountPercent`.
 */
export function LookPieces({ products, selected, colors, percent }: { products: Piece[]; selected: string[]; colors: (string | null)[]; percent: number | null }) {
  const t = useTranslations("looks");
  const tc = useTranslations("colors");
  const locale = useLocale();
  const [ids, setIds] = useState(selected);
  const [colorOf, setColorOf] = useState<Record<string, string>>(() =>
    Object.fromEntries(selected.map((id, i) => [id, colors[i] ? colorName(tc, colors[i]!) : ""])),
  );
  const [pct, setPct] = useState(percent ? String(percent) : "");
  const byId = new Map(products.map((p) => [p.id, p]));
  const sum = ids.reduce((n, id) => n + (byId.get(id)?.price ?? 0), 0);
  const p = Number(pct);
  const valid = Number.isInteger(p) && p >= 1 && p <= 90;
  const off = valid && ids.length >= 2 ? Math.floor((sum * p) / 100) : 0;
  const money = (n: number) => formatDZD(n, locale as "ar" | "fr");

  return (
    <>
      <ProductPicker products={products} selected={selected} legend={t("pickLegend")} hint={t("productsHint")} max={12} onChange={setIds} />

      {ids.length ? (
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold text-foreground/80">{t("colorsLegend")}</legend>
          <p className="text-[11px] text-muted-foreground">{t("colorsHint")}</p>
          <ul className="space-y-2">
            {ids.map((id, i) => {
              const piece = byId.get(id);
              return (
                <li key={id} className="flex items-center gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-[10px] font-bold">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-xs">{piece?.name ?? id}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">{piece?.price != null ? money(piece.price) : "—"}</span>
                  <Input
                    name="productColors"
                    value={colorOf[id] ?? ""}
                    onChange={(e) => setColorOf((m) => ({ ...m, [id]: e.target.value }))}
                    placeholder={t("colorPlaceholder")}
                    maxLength={40}
                    className="h-9 w-28 shrink-0 text-xs"
                  />
                </li>
              );
            })}
          </ul>
        </fieldset>
      ) : null}

      <fieldset className="space-y-2 rounded-2xl border border-border p-3">
        <legend className="px-1 text-xs font-semibold text-foreground/80">{t("bundleLegend")}</legend>
        <div className="flex items-center gap-2">
          <label htmlFor="look-percent" className="text-xs">{t("percentLabel")}</label>
          <Input id="look-percent" name="discountPercent" type="number" inputMode="numeric" min={1} max={90} step={1} value={pct} onChange={(e) => setPct(e.target.value)} placeholder="10" className="h-9 w-20 text-center" />
          <span className="text-xs">%</span>
        </div>
        <p className="text-[11px] text-muted-foreground">{t("percentHint")}</p>
        {ids.length >= 2 ? (
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-xs">
            <dt className="text-muted-foreground">{t("piecesTotal", { n: ids.length })}</dt>
            <dd className="tabular-nums">{money(sum)}</dd>
            {off > 0 ? (
              <>
                <dt className="font-semibold">{t("lookPrice")}</dt>
                <dd className="font-semibold tabular-nums">{money(sum - off)}</dd>
                <dt className="text-muted-foreground">{t("customerSaves")}</dt>
                <dd className="tabular-nums text-emerald-500">-{money(off)}</dd>
              </>
            ) : null}
          </dl>
        ) : pct ? (
          <p className="text-[11px] text-amber-500">{t("needTwo")}</p>
        ) : null}
      </fieldset>
    </>
  );
}
