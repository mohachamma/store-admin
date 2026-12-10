"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { readI18n } from "@/components/form/fields";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import type { MeasureKey, SizeGuideInput } from "@/lib/api/types";
import { requireSession } from "@/lib/auth";
import { MEASURE_KEYS, type GridColumn, type GridRow } from "./presets";

const MAX_IMAGE = 3 * 1024 * 1024;
const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));

export async function saveSizeGuideAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("sizeGuides");
  const tf = await getTranslations("form");
  const name = String(form.get("name") ?? "").trim();
  if (!name) return { error: t("errors.name") };
  let grid: { columns: GridColumn[]; rows: GridRow[] };
  try {
    grid = JSON.parse(String(form.get("grid") ?? "")) as typeof grid;
  } catch {
    return { error: tf("saveFailed") };
  }
  const columns: SizeGuideInput["columns"] = grid.columns.map((c) => ({
    key: (c.key === "custom" || (MEASURE_KEYS as string[]).includes(c.key) ? c.key : "custom") as MeasureKey,
    label: { ar: c.label.ar.trim(), fr: c.label.fr.trim(), en: c.label.en.trim() },
  }));
  if (columns.length === 0) return { error: t("errors.noColumn") };
  if (columns.some((c) => c.key === "custom" && !c.label?.ar && !c.label?.fr && !c.label?.en)) return { error: t("errors.customLabel") };
  const rows: SizeGuideInput["rows"] = [];
  for (const r of grid.rows) {
    if (!r.size.trim()) continue;
    const fit = { heightMin: num(r.heightMin), heightMax: num(r.heightMax), weightMin: num(r.weightMin), weightMax: num(r.weightMax) };
    if (Object.values(fit).some((v) => v !== null && (!Number.isFinite(v) || v < 0))) return { error: t("errors.number", { size: r.size }) };
    if ((fit.heightMin !== null && fit.heightMax !== null && fit.heightMin > fit.heightMax) || (fit.weightMin !== null && fit.weightMax !== null && fit.weightMin > fit.weightMax)) return { error: t("errors.range", { size: r.size }) };
    rows.push({ size: r.size.trim(), values: columns.map((_, i) => (r.values[i] ?? "").trim()), ...fit });
  }
  if (rows.length === 0) return { error: t("errors.noRow") };
  const seen = new Set<string>();
  for (const r of rows) {
    const k = r.size.toLowerCase();
    if (seen.has(k)) return { error: t("errors.duplicate", { size: r.size }) };
    seen.add(k);
  }
  try {
    let imageUrl = String(form.get("imageUrl") ?? "") || null;
    const file = form.get("image");
    if (file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/") || file.size > MAX_IMAGE) return { error: tf("uploadFailed") };
      imageUrl = await api.uploadImage(token, file);
    }
    await api.saveSizeGuide(token, String(form.get("id") ?? "") || null, {
      name,
      unit: form.get("unit") === "in" ? "in" : "cm",
      title: readI18n(form, "title"),
      intro: readI18n(form, "intro"),
      howToMeasure: readI18n(form, "howTo"),
      fitNote: readI18n(form, "fitNote"),
      columns,
      rows,
      imageUrl,
    });
  } catch (e) {
    const status = (e as { status?: number }).status;
    return { error: status === 422 ? `${t("errors.invalid")} ${(e as Error).message}` : tf("saveFailed") };
  }
  revalidatePath("/size-guides");
  return { ok: true, at: Date.now() };
}

export async function deleteSizeGuideAction(id: string) {
  await api.deleteSizeGuide(await requireSession(), id);
  revalidatePath("/size-guides");
}

export async function moveSizeGuideAction(id: string, direction: -1 | 1) {
  await api.moveSizeGuide(await requireSession(), id, direction);
  revalidatePath("/size-guides");
}
