"use client";

import { ArrowDown, ArrowUp, Loader2, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { I18nFields } from "@/components/form/fields";
import type { FormState } from "@/components/form/FormSheet";
import { ImageField } from "@/components/form/ImageField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AdminSizeGuide, I18n, MeasureKey } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { saveSizeGuideAction } from "./actions";
import { MEASURE_KEYS, PRESETS, type GridColumn, type GridRow } from "./presets";

const MAX_COLUMNS = 8;
const MAX_ROWS = 24;
const LANGS = [
  { key: "ar", label: "AR", dir: "rtl" },
  { key: "fr", label: "FR", dir: "ltr" },
  { key: "en", label: "EN", dir: "ltr" },
] as const;
const area = "w-full rounded-xl border border-transparent bg-secondary px-4 py-3 text-sm outline-none transition focus-visible:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/15";
const cell = "h-9 w-full min-w-[4.5rem] rounded-lg border border-transparent bg-secondary px-2 text-center text-sm outline-none focus-visible:border-foreground/20";

const blankRow = (n: number): GridRow => ({ size: "", values: Array.from({ length: n }, () => ""), heightMin: "", heightMax: "", weightMin: "", weightMax: "" });
const str = (v: number | null) => (v === null ? "" : String(v));

/** Multi-line text in the three languages (how to measure, fit note). */
function I18nArea({ name, label, hint, defaults }: { name: string; label: string; hint?: string; defaults?: I18n }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold text-foreground/80">{label}</legend>
      {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
      {LANGS.map((l) => (
        <div key={l.key} className="flex items-start gap-2">
          <span className="mt-3 w-7 shrink-0 text-center text-[10px] font-bold text-muted-foreground">{l.label}</span>
          <textarea name={`${name}.${l.key}`} rows={3} maxLength={1500} dir={l.dir} defaultValue={defaults?.[l.key] ?? ""} aria-label={`${label} (${l.label})`} className={area} />
        </div>
      ))}
    </fieldset>
  );
}

/** The size guide form: texts, the measurement table (columns × sizes) and the optional "find my size" ranges. */
export function GuideEditor({ guide }: { guide?: AdminSizeGuide }) {
  const t = useTranslations("sizeGuides");
  const tf = useTranslations("form");
  const router = useRouter();
  const [columns, setColumns] = useState<GridColumn[]>(() => guide?.columns.map((c) => ({ key: c.key as MeasureKey, label: { ...c.label } })) ?? PRESETS.menTops.columns);
  const [rows, setRows] = useState<GridRow[]>(
    () => guide?.rows.map((r) => ({ size: r.size, values: [...r.values], heightMin: str(r.heightMin), heightMax: str(r.heightMax), weightMin: str(r.weightMin), weightMax: str(r.weightMax) })) ?? PRESETS.menTops.rows,
  );
  const [finder, setFinder] = useState(() => (guide ? guide.rows.some((r) => r.heightMin !== null || r.weightMin !== null) : true));
  const [state, action, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const next = await saveSizeGuideAction(prev, form);
    if (next.ok) router.push("/size-guides");
    return next;
  }, {});

  const label = (c: GridColumn) => (c.key === "custom" ? c.label.ar || c.label.fr || c.label.en || t("customColumn") : t(`measures.${c.key}`));

  function applyPreset(key: keyof typeof PRESETS) {
    if (rows.some((r) => r.size.trim()) && !window.confirm(t("presetConfirm"))) return;
    setColumns(PRESETS[key].columns.map((c) => ({ ...c, label: { ...c.label } })));
    setRows(PRESETS[key].rows.map((r) => ({ ...r, values: [...r.values] })));
    setFinder(PRESETS[key].rows.some((r) => r.heightMin));
  }
  const addColumn = () => {
    if (columns.length >= MAX_COLUMNS) return;
    const unused = MEASURE_KEYS.find((k) => !columns.some((c) => c.key === k)) ?? "custom";
    setColumns((l) => [...l, { key: unused, label: { ar: "", fr: "", en: "" } }]);
    setRows((l) => l.map((r) => ({ ...r, values: [...r.values, ""] })));
  };
  const removeColumn = (i: number) => {
    setColumns((l) => l.filter((_, k) => k !== i));
    setRows((l) => l.map((r) => ({ ...r, values: r.values.filter((_, k) => k !== i) })));
  };
  const moveColumn = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= columns.length) return;
    const swap = <T,>(a: T[]) => { const n = [...a]; [n[i], n[j]] = [n[j]!, n[i]!]; return n; };
    setColumns(swap);
    setRows((l) => l.map((r) => ({ ...r, values: swap(r.values) })));
  };
  const setColumn = (i: number, patch: Partial<GridColumn>) => setColumns((l) => l.map((c, k) => (k === i ? { ...c, ...patch } : c)));
  const setRow = (i: number, patch: Partial<GridRow>) => setRows((l) => l.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const moveRow = (i: number, d: -1 | 1) =>
    setRows((l) => {
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      const n = [...l];
      [n[i], n[j]] = [n[j]!, n[i]!];
      return n;
    });
  const grid = JSON.stringify({ columns, rows: finder ? rows : rows.map((r) => ({ ...r, heightMin: "", heightMax: "", weightMin: "", weightMax: "" })) });

  return (
    <form action={action} className="mx-auto max-w-4xl space-y-4">
      <Link href="/size-guides" className="text-xs text-muted-foreground hover:text-foreground">← {t("back")}</Link>
      <h1 className="font-display text-3xl font-medium">{guide ? t("editTitle") : t("newTitle")}</h1>
      {guide ? <input type="hidden" name="id" value={guide.id} /> : null}
      <input type="hidden" name="grid" value={grid} readOnly />

      <Card>
        <CardHeader><CardTitle>{t("basic")}</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <label className="block space-y-2 text-xs font-semibold text-foreground/80">
            {t("name")}
            <Input name="name" required maxLength={80} defaultValue={guide?.name ?? ""} placeholder={t("namePlaceholder")} />
            <span className="block text-[11px] font-normal text-muted-foreground">{t("nameHint")}</span>
          </label>
          <I18nFields name="title" label={t("titleField")} defaults={guide?.title} hint={t("titleHint")} />
          <I18nFields name="intro" label={t("intro")} defaults={guide?.intro} hint={t("introHint")} />
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-foreground/80">{t("unit")}</legend>
            <div className="flex gap-2">
              {(["cm", "in"] as const).map((u) => (
                <label key={u} className="flex h-10 flex-1 cursor-pointer items-center justify-center rounded-xl border border-border text-sm font-medium transition has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper">
                  <input type="radio" name="unit" value={u} defaultChecked={(guide?.unit ?? "cm") === u} className="sr-only" />
                  {t(`units.${u}`)}
                </label>
              ))}
            </div>
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("table")}</CardTitle>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("tableHint")}</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground/80">{t("presets")}</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => (
                <button key={k} type="button" onClick={() => applyPreset(k)} className="rounded-full border border-border px-3 py-1.5 text-xs font-medium transition hover:border-ink hover:text-ink">
                  {t(`preset.${k}`)}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">{t("presetsHint")}</p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground/80">{t("columns")}</p>
            <ul className="space-y-2">
              {columns.map((c, i) => (
                <li key={i} className="space-y-2 rounded-2xl border border-border/70 p-3">
                  <div className="flex items-center gap-2">
                    <select
                      value={c.key}
                      onChange={(e) => setColumn(i, { key: e.target.value as MeasureKey })}
                      aria-label={t("columns")}
                      className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
                    >
                      {MEASURE_KEYS.map((k) => (
                        <option key={k} value={k}>{t(`measures.${k}`)}</option>
                      ))}
                      <option value="custom">{t("customColumn")}</option>
                    </select>
                    <button type="button" onClick={() => moveColumn(i, -1)} disabled={i === 0} aria-label={t("moveUp")} className="grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ArrowUp className="size-4" /></button>
                    <button type="button" onClick={() => moveColumn(i, 1)} disabled={i === columns.length - 1} aria-label={t("moveDown")} className="grid size-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ArrowDown className="size-4" /></button>
                    <button type="button" onClick={() => removeColumn(i)} disabled={columns.length === 1} aria-label={tf("delete")} className="grid size-9 place-items-center rounded-full text-destructive hover:bg-destructive/10 disabled:opacity-30"><X className="size-4" /></button>
                  </div>
                  {c.key === "custom" ? (
                    <div className="grid gap-2 sm:grid-cols-3">
                      {LANGS.map((l) => (
                        <Input key={l.key} dir={l.dir} value={c.label[l.key]} maxLength={40} placeholder={`${t("customLabel")} (${l.label})`} onChange={(e) => setColumn(i, { label: { ...c.label, [l.key]: e.target.value } })} />
                      ))}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" size="sm" onClick={addColumn} disabled={columns.length >= MAX_COLUMNS}><Plus /> {t("addColumn")}</Button>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-secondary/60 p-3">
            <input type="checkbox" checked={finder} onChange={(e) => setFinder(e.target.checked)} className="mt-1 size-4 accent-[var(--ink)]" />
            <span>
              <span className="block text-sm font-medium">{t("finder")}</span>
              <span className="block text-[11px] text-muted-foreground">{t("finderHint")}</span>
            </span>
          </label>

          <div className="relative -mx-2 overflow-x-auto px-2">
            <table className="w-full border-separate border-spacing-1 text-xs">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="px-1 text-start font-semibold">{t("size")}</th>
                  {columns.map((c, i) => <th key={i} className="px-1 font-semibold">{label(c)}</th>)}
                  {finder ? (
                    <>
                      <th className="px-1 font-semibold">{t("heightRange")}</th>
                      <th className="px-1 font-semibold">{t("weightRange")}</th>
                    </>
                  ) : null}
                  <th aria-hidden />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td><input value={r.size} maxLength={12} onChange={(e) => setRow(i, { size: e.target.value })} aria-label={t("size")} className={cn(cell, "font-semibold")} dir="ltr" /></td>
                    {columns.map((c, k) => (
                      <td key={k}>
                        <input
                          value={r.values[k] ?? ""}
                          maxLength={20}
                          dir="ltr"
                          aria-label={`${r.size} · ${label(c)}`}
                          onChange={(e) => setRow(i, { values: columns.map((_, j) => (j === k ? e.target.value : (r.values[j] ?? ""))) })}
                          className={cell}
                        />
                      </td>
                    ))}
                    {finder ? (
                      <>
                        <td>
                          <div className="flex items-center gap-1" dir="ltr">
                            <input value={r.heightMin} inputMode="numeric" onChange={(e) => setRow(i, { heightMin: e.target.value })} aria-label={`${r.size} · ${t("heightMin")}`} className={cn(cell, "min-w-[3.5rem]")} />
                            <span className="text-muted-foreground">–</span>
                            <input value={r.heightMax} inputMode="numeric" onChange={(e) => setRow(i, { heightMax: e.target.value })} aria-label={`${r.size} · ${t("heightMax")}`} className={cn(cell, "min-w-[3.5rem]")} />
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-1" dir="ltr">
                            <input value={r.weightMin} inputMode="numeric" onChange={(e) => setRow(i, { weightMin: e.target.value })} aria-label={`${r.size} · ${t("weightMin")}`} className={cn(cell, "min-w-[3.5rem]")} />
                            <span className="text-muted-foreground">–</span>
                            <input value={r.weightMax} inputMode="numeric" onChange={(e) => setRow(i, { weightMax: e.target.value })} aria-label={`${r.size} · ${t("weightMax")}`} className={cn(cell, "min-w-[3.5rem]")} />
                          </div>
                        </td>
                      </>
                    ) : null}
                    <td>
                      <div className="flex">
                        <button type="button" onClick={() => moveRow(i, -1)} disabled={i === 0} aria-label={t("moveUp")} className="grid size-8 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
                        <button type="button" onClick={() => moveRow(i, 1)} disabled={i === rows.length - 1} aria-label={t("moveDown")} className="grid size-8 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
                        <button type="button" onClick={() => setRows((l) => l.filter((_, k) => k !== i))} disabled={rows.length === 1} aria-label={tf("delete")} className="grid size-8 place-items-center rounded-full text-destructive hover:bg-destructive/10 disabled:opacity-30"><Trash2 className="size-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {finder ? <p className="text-[11px] text-muted-foreground">{t("finderUnits")}</p> : null}
          <Button type="button" variant="outline" size="sm" onClick={() => setRows((l) => [...l, blankRow(columns.length)])} disabled={rows.length >= MAX_ROWS}><Plus /> {t("addRow")}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t("help")}</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <I18nArea name="howTo" label={t("howTo")} hint={t("howToHint")} defaults={guide?.howToMeasure} />
          <ImageField name="image" label={t("diagram")} currentUrl={guide?.imageUrl ?? null} maxSize={1200} contain />
          <I18nArea name="fitNote" label={t("fitNote")} hint={t("fitNoteHint")} defaults={guide?.fitNote} />
        </CardContent>
      </Card>

      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : null} {tf("save")}
      </Button>
    </form>
  );
}
