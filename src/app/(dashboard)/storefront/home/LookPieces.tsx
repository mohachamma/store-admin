"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ImageField } from "@/components/form/ImageField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDZD } from "@/lib/format";
import { colorName } from "@/lib/color-name";
import { ProductPicker } from "../../catalog/ProductPicker";

type Piece = { id: string; name: string; image: string | null; price: number | null };
type Version = { key: string; imageUrl: string | null; colors: Record<string, string> };
const MAX_VERSIONS = 12;

/**
 * The pieces of a look (picked in order), the color each one is worn in, the look's color versions and its percent
 * with a live preview: pieces total → look price → saving. Posts `productIds`, `productColors` (same order),
 * `discountPercent`, and per version `versionKeys` + `v_<key>` (photo) + `v_<key>_colors` (same order as the pieces).
 */
export function LookPieces({
  products,
  selected,
  colors,
  percent,
  versions: initialVersions = [],
}: {
  products: Piece[];
  selected: string[];
  colors: (string | null)[];
  percent: number | null;
  versions?: { id: string; imageUrl: string; colors: (string | null)[] }[];
}) {
  const t = useTranslations("looks");
  const tc = useTranslations("colors");
  const locale = useLocale();
  const [ids, setIds] = useState(selected);
  const [colorOf, setColorOf] = useState<Record<string, string>>(() =>
    Object.fromEntries(selected.map((id, i) => [id, colors[i] ? colorName(tc, colors[i]!) : ""])),
  );
  const [pct, setPct] = useState(percent ? String(percent) : "");
  const [versions, setVersions] = useState<Version[]>(() =>
    initialVersions.map((v) => ({
      key: v.id,
      imageUrl: v.imageUrl,
      colors: Object.fromEntries(selected.map((id, i) => [id, v.colors[i] ? colorName(tc, v.colors[i]!) : ""])),
    })),
  );
  const setVersionColor = (key: string, id: string, value: string) =>
    setVersions((vs) => vs.map((v) => (v.key === key ? { ...v, colors: { ...v.colors, [id]: value } } : v)));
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

      {ids.length ? (
        <fieldset className="space-y-3 rounded-2xl border border-border p-3">
          <legend className="px-1 text-xs font-semibold text-foreground/80">{t("versionsLegend")}</legend>
          <p className="text-[11px] text-muted-foreground">{t("versionsHint")}</p>
          {versions.map((v, n) => (
            <div key={v.key} className="space-y-2 rounded-xl bg-secondary/40 p-3">
              <input type="hidden" name="versionKeys" value={v.key} />
              <div className="flex items-start justify-between gap-2">
                <ImageField name={`v_${v.key}`} label={t("versionImage", { n: n + 1 })} currentUrl={v.imageUrl} maxSize={1200} cutout trim />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={t("versionRemove", { n: n + 1 })}
                  onClick={() => setVersions((vs) => vs.filter((x) => x.key !== v.key))}
                >
                  <Trash2 />
                </Button>
              </div>
              <ul className="space-y-1.5">
                {ids.map((id, i) => (
                  <li key={id} className="flex items-center gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-secondary text-[10px] font-bold">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-xs">{byId.get(id)?.name ?? id}</span>
                    <Input
                      name={`v_${v.key}_colors`}
                      value={v.colors[id] ?? ""}
                      onChange={(e) => setVersionColor(v.key, id, e.target.value)}
                      placeholder={colorOf[id] || t("colorPlaceholder")}
                      maxLength={40}
                      className="h-9 w-28 shrink-0 text-xs"
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {versions.length < MAX_VERSIONS ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setVersions((vs) => [...vs, { key: `new${Date.now().toString(36)}`, imageUrl: null, colors: {} }])}
            >
              <Plus /> {t("versionAdd")}
            </Button>
          ) : null}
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
