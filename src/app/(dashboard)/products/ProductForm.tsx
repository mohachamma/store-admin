"use client";

import { Camera, ChevronLeft, ChevronRight, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { COLOR_PRESETS, ColorSwatchPicker, presetByName } from "@/components/form/ColorSwatchPicker";
import { colorName } from "@/lib/color-name";
import { colorKeyFromAnyLanguage, normalizeColor } from "@/lib/color-lookup";
import { I18nFields, readI18n, SwitchField } from "@/components/form/fields";
import { AutoI18nFields } from "@/components/form/AutoI18nFields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Audience, AdminBrand, AdminCategory, AdminProduct, ProductInput } from "@/lib/api/types";
import { formatBytes, optimizeImage } from "@/lib/image-optimize";
import { type CutoutEngine, removeBackground } from "@/lib/remove-background";
import { CutoutChoice } from "@/components/form/CutoutChoice";
import { cn } from "@/lib/utils";
import { CameraScanner } from "@/components/scan/CameraScanner";
import { deleteProductAction, saveProductAction, uploadProductImageAction } from "./actions";
import { AUDIENCES, AudienceOptions } from "./AudienceSelect";

interface Row {
  key: string;
  id?: string;
  size: string;
  color: string;
  /** Exact swatch color "#rrggbb" ("" = not chosen). */
  colorHex: string;
  /** What the owner is typing in the color field (shown as typed until he leaves the field). */
  colorDraft?: string;
  sku: string;
  /** Code on the label (EAN, UPC…), "" = none. */
  barcode: string;
  stock: string;
  price: string;
  compare: string;
  cost: string;
}

const MAX_IMAGES = 10;
const SIZE_SETS = [["XS", "S", "M", "L", "XL"], ["40", "41", "42", "43", "44"]];
const select = "h-11 w-full rounded-xl bg-secondary px-4 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/15";
const cell = "h-10 rounded-lg px-2.5 text-center";

let seq = 0;
const newKey = () => `r${++seq}`;
const toRow = (v: AdminProduct["variants"][number]): Row => ({ key: newKey(), id: v.id, size: v.size, color: v.color, colorHex: v.colorHex ?? "", sku: v.sku ?? "", barcode: v.barcode ?? "", stock: String(v.stock), price: String(v.price), compare: v.compareAtPrice ? String(v.compareAtPrice) : "", cost: v.costPrice === null || v.costPrice === undefined ? "" : String(v.costPrice) });

export function ProductForm({ product, categories, brands, guides = [], owners = [], showCost = true, canDelete = true }: {
  product?: AdminProduct; categories: AdminCategory[]; brands: AdminBrand[]; guides?: { id: string; name: string }[];
  /** Team members a product can be put in the charge of (empty = no choice shown; the API keeps the current one). */
  owners?: { id: string; email: string }[];
  /** Cost prices are only for members with the finance permission (the API also hides and keeps them). */
  showCost?: boolean;
  canDelete?: boolean;
}) {
  const t = useTranslations("products");
  const tc = useTranslations("colors");
  // Common colors are stored by their English key (the storefront shows them in each visitor's language);
  // here they are shown and typed in the dashboard's language.
  const showColor = (name: string) => colorName(tc, name);
  // A color typed in Arabic, French or English ("أحمر", "rouge", "red") is recognised and gets its dot.
  const colorKeyOf = (typed: string) => colorKeyFromAnyLanguage(typed) ?? COLOR_PRESETS.find((p) => normalizeColor(tc(p.key)) === normalizeColor(typed))?.key;
  const router = useRouter();
  const [pending, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  // Each photo may belong to one color ("" = shown for every color).
  const [images, setImages] = useState<{ url: string; color: string }[]>(product?.images.map((i) => ({ url: i.url, color: i.color ?? "" })) ?? []);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState(false);
  // Off by default: most product photos are already clean. Uses the "precise" engine (any object, not only people).
  const [cutout, setCutout] = useState(false);
  // Precise first: product photos are often the garment alone, which the fast (people-only) engine damages.
  const [engine, setEngine] = useState<CutoutEngine>("precise");
  const [cutKept, setCutKept] = useState(0);
  const [shrunk, setShrunk] = useState<{ count: number; before: number; after: number } | null>(null);
  const [rows, setRows] = useState<Row[]>(product?.variants.map(toRow) ?? []);
  const [error, setError] = useState<string | null>(null);
  /** Row whose label is being read with the camera. */
  const [scanRow, setScanRow] = useState<string | null>(null);

  // The distinct color names of the variants (used to link photos to colors).
  const colorNames = [...new Set(rows.map((r) => r.color.trim()).filter(Boolean))];
  const setRow = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addSizes = (sizes: string[]) =>
    setRows((rs) => {
      const have = new Set(rs.map((r) => `${r.size.toLowerCase()}|${r.color.toLowerCase()}`));
      const template = rs[0];
      const added = sizes.filter((s) => !have.has(`${s.toLowerCase()}|${(template?.color ?? "").toLowerCase()}`)).map((size): Row => ({ key: newKey(), size, color: template?.color ?? "", colorHex: template?.colorHex ?? "", sku: "", barcode: "", stock: "0", price: template?.price ?? "", compare: template?.compare ?? "", cost: template?.cost ?? "" }));
      return [...rs, ...added];
    });

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setImageError(false);
    setCutKept(0);
    setShrunk(null);
    setUploading(true);
    const urls: string[] = [];
    const total = { count: 0, before: 0, after: 0 };
    for (const file of Array.from(files).slice(0, MAX_IMAGES - images.length)) {
      try {
        let source = file;
        if (cutout) {
          try {
            source = await removeBackground(file, { engine, trim: false }); // keeps the photo's framing
          } catch (e) {
            console.warn("background removal failed", e);
            setCutKept((n) => n + 1); // nothing found in front or no connection: the photo is kept as it was
          }
        }
        const { file: small } = await optimizeImage(source, { maxSize: 1600, keepAlpha: source !== file }); // resized + WebP in the browser first
        const form = new FormData();
        form.append("file", small);
        const r = await uploadProductImageAction(form);
        if ("url" in r) {
          urls.push(r.url);
          total.count += 1;
          total.before += file.size;
          total.after += small.size;
        }
        else setImageError(true);
      } catch {
        setImageError(true);
      }
    }
    setImages((prev) => [...prev, ...urls.map((url) => ({ url, color: "" }))].slice(0, MAX_IMAGES));
    setShrunk(total.count ? total : null);
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
  }
  const moveImage = (i: number, d: -1 | 1) =>
    setImages((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = readI18n(f, "name");
    const description = readI18n(f, "description");
    const categoryId = String(f.get("categoryId") ?? "");
    const isPublished = f.get("isPublished") === "on";
    if (!name.ar) return setError(t("errors.nameRequired"));
    if (!categoryId) return setError(t("errors.categoryRequired"));

    const variants: ProductInput["variants"] = [];
    const seen = new Set<string>();
    for (const r of rows) {
      const price = Number(r.price);
      const compare = r.compare.trim() ? Number(r.compare) : null;
      if (!r.size.trim()) continue;
      if (!Number.isInteger(price) || price < 1) return setError(t("errors.price"));
      if (compare !== null && (!Number.isInteger(compare) || compare <= price)) return setError(t("errors.compare"));
      const k = `${r.size.trim().toLowerCase()}|${r.color.trim().toLowerCase()}`;
      if (seen.has(k)) return setError(t("errors.duplicate"));
      seen.add(k);
      variants.push({ id: r.id, size: r.size.trim(), color: r.color.trim(), colorHex: r.colorHex || null, sku: r.sku.trim() || null, barcode: r.barcode.replace(/\s+/g, "").toUpperCase() || null, stock: Math.max(0, Math.floor(Number(r.stock) || 0)), price, compareAtPrice: compare, costPrice: r.cost.trim() ? Number(r.cost) : null });
    }
    if (isPublished && variants.length === 0) return setError(t("errors.needVariant"));
    if (isPublished && images.length === 0) return setError(t("errors.needImage"));

    setError(null);
    start(async () => {
      const r = await saveProductAction(product?.id ?? null, {
        name, description, categoryId, brandId: String(f.get("brandId") ?? "") || null, isPublished, isNew: f.get("isNew") === "on", sizeGuideId: String(f.get("sizeGuideId") ?? "") || null, ...(owners.length ? { ownerId: String(f.get("ownerId") ?? "") || null } : {}), audience: (AUDIENCES.includes(String(f.get("audience")) as Audience) ? String(f.get("audience")) : "unisex") as Audience, images: images.map((i) => i.url), imageColors: images.map((i) => i.color || null), variants,
      });
      if (r.ok) return router.push("/products");
      setError(r.code === "barcode_taken" ? t("errors.barcodeTaken") : r.code === "invalid_barcode" ? t("errors.barcodeInvalid") : r.code === "conflict" ? t("errors.sku") : `${t("errors.generic")}${r.message ? ` (${r.message})` : ""}`);
    });
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-4">
      <Link href="/products" className="text-xs text-muted-foreground hover:text-foreground">← {t("back")}</Link>
      <h1 className="font-display text-3xl font-medium">{product ? t("editTitle") : t("newTitle")}</h1>

      <Card>
        <CardHeader><CardTitle>{t("basic")}</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <AutoI18nFields name="name" label={t("name")} defaults={product?.name} required />
          <I18nFields name="description" label={t("description")} defaults={product?.description} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2 text-xs font-semibold text-foreground/80">
              {t("category")}
              <select name="categoryId" defaultValue={product?.categoryId ?? ""} required className={select}>
                <option value="">{t("chooseCategory")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{"— ".repeat(c.depth)}{c.name.ar}{c.name.fr ? ` · ${c.name.fr}` : ""}</option>
                ))}
              </select>
            </label>
            <label className="space-y-2 text-xs font-semibold text-foreground/80">
              {t("brand")}
              <select name="brandId" defaultValue={product?.brandId ?? ""} className={select}>
                <option value="">{t("noBrand")}</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-2 text-xs font-semibold text-foreground/80 sm:col-span-2">
              {t("sizeGuide")}
              <select name="sizeGuideId" defaultValue={product?.sizeGuideId ?? ""} className={select}>
                <option value="">{t("sizeGuideFromCategory")}</option>
                {guides.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
              <span className="block text-[11px] font-normal text-muted-foreground">{t("sizeGuideHint")}</span>
            </label>
            {owners.length ? (
              <label className="space-y-2 text-xs font-semibold text-foreground/80 sm:col-span-2">
                {t("owner")}
                <select name="ownerId" defaultValue={product?.ownerId ?? ""} className={select}>
                  <option value="">{t("ownerNone")}</option>
                  {owners.map((o) => (
                    <option key={o.id} value={o.id} dir="ltr">{o.email}</option>
                  ))}
                  {product?.ownerId && !owners.some((o) => o.id === product.ownerId) ? <option value={product.ownerId}>{product.ownerId}</option> : null}
                </select>
                <span className="block text-[11px] font-normal text-muted-foreground">{t("ownerHint")}</span>
              </label>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("images")}</CardTitle>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("imagesHint")}</p>
          </div>
          <Button type="button" variant="outline" size="sm" disabled={uploading || images.length >= MAX_IMAGES} onClick={() => fileInput.current?.click()}>
            {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />} {t("addImages")}
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <CutoutChoice
            enabled={cutout}
            engine={engine}
            disabled={uploading}
            onChange={(on, e) => {
              setCutout(on);
              setEngine(e);
            }}
          />
          {uploading && cutout ? <p className="text-[11px] text-muted-foreground">{t(engine === "precise" ? "cutting" : "cuttingFast")}</p> : null}
          {shrunk && !uploading ? (
            <p role="status" className="text-[11px] text-muted-foreground">
              {t("photosShrunk", { count: shrunk.count, before: formatBytes(shrunk.before), after: formatBytes(shrunk.after) })}
            </p>
          ) : null}
          {cutKept > 0 && !uploading ? <p role="status" className="text-[11px] text-amber-400 light:text-amber-700">{t("cutoutKept", { count: cutKept })}</p> : null}
          <input ref={fileInput} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" tabIndex={-1} onChange={(e) => void onFiles(e.target.files)} />
          {images.length === 0 && !uploading ? (
            <button type="button" onClick={() => fileInput.current?.click()} className="grid w-full place-items-center gap-2 rounded-2xl border border-dashed border-border py-10 text-sm text-muted-foreground">
              <ImagePlus className="size-6" strokeWidth={1.5} /> {t("addImages")}
            </button>
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {images.map(({ url, color }, i) => (
                <li key={url} className="space-y-1.5">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-secondary">
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of uploaded photos */}
                    <img src={url} alt="" className="size-full object-contain p-1" />
                    {i === 0 ? <span className="absolute start-1 top-1 rounded-full bg-ink px-2 py-0.5 text-[9px] font-bold text-paper">{t("cover")}</span> : null}
                    <button type="button" onClick={() => setImages((l) => l.filter((_, k) => k !== i))} aria-label={t("removeImage")} title={t("removeImage")} className="absolute end-1 top-1 grid size-6 place-items-center rounded-full bg-background/90 shadow">
                      <X className="size-3.5" />
                    </button>
                  </div>
                  <div className="flex justify-center gap-1">
                    <button type="button" disabled={i === 0} onClick={() => moveImage(i, -1)} aria-label={t("moveEarlier")} title={t("moveEarlier")} className="grid size-8 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ChevronLeft className="size-4 rtl:rotate-180" /></button>
                    <button type="button" disabled={i === images.length - 1} onClick={() => moveImage(i, 1)} aria-label={t("moveLater")} title={t("moveLater")} className="grid size-8 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ChevronRight className="size-4 rtl:rotate-180" /></button>
                  </div>
                  {colorNames.length > 0 ? (
                    <select value={color} onChange={(e) => setImages((l) => l.map((x, k) => (k === i ? { ...x, color: e.target.value } : x)))} aria-label={t("imageColor")} className="h-8 w-full rounded-lg bg-secondary px-2 text-[11px]">
                      <option value="">{t("allColors")}</option>
                      {colorNames.map((n) => (
                        <option key={n} value={n}>{showColor(n)}</option>
                      ))}
                    </select>
                  ) : null}
                </li>
              ))}
              {uploading ? <li className="grid aspect-[4/5] place-items-center rounded-xl bg-secondary"><Loader2 className="size-5 animate-spin text-muted-foreground" /></li> : null}
            </ul>
          )}
          {uploading ? <p className="text-[11px] text-muted-foreground">{t("uploading")}</p> : null}
          {imageError ? <p role="alert" className="text-[11px] text-destructive">{t("uploadFailed")}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("variantsTitle")}</CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={() => setRows((rs) => [...rs, { key: newKey(), size: "", color: rs[0]?.color ?? "", colorHex: rs[0]?.colorHex ?? "", sku: "", barcode: "", stock: "0", price: rs[0]?.price ?? "", compare: rs[0]?.compare ?? "", cost: rs[0]?.cost ?? "" }])}>
            <Plus /> {t("addVariant")}
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-muted-foreground">{t("quickSizes")}:</span>
            {SIZE_SETS.map((set) => (
              <button key={set[0]} type="button" onClick={() => addSizes(set)} className="rounded-full border border-border px-3 py-1 text-xs font-semibold transition hover:border-foreground" dir="ltr">
                {set[0]}–{set[set.length - 1]}
              </button>
            ))}
          </div>
          {rows.length === 0 ? (
            <p className="rounded-xl bg-secondary px-4 py-6 text-center text-xs text-muted-foreground">{t("noVariantsHint")}</p>
          ) : (
            <div className="space-y-2">
              <div className={cn("hidden gap-2 px-1 text-[10px] font-semibold text-muted-foreground md:grid", showCost ? "grid-cols-[1fr_1fr_1.2fr_.8fr_1fr_1fr_1fr_2rem]" : "grid-cols-[1fr_1fr_1.2fr_.8fr_1fr_1fr_2rem]")}>
                <span>{t("size")}</span><span>{t("color")}</span><span>{t("sku")}</span><span>{t("stockLabel")}</span><span>{t("price")}</span><span>{t("compare")}</span>{showCost ? <span>{t("cost")}</span> : null}<span />
              </div>
              {rows.map((r) => (
                <div key={r.key} className={cn("grid grid-cols-3 gap-2 rounded-2xl border border-border p-2 md:border-0 md:p-0", showCost ? "md:grid-cols-[1fr_1fr_1.2fr_.8fr_1fr_1fr_1fr_2rem]" : "md:grid-cols-[1fr_1fr_1.2fr_.8fr_1fr_1fr_2rem]")}>
                  <Field label={t("size")}><Input className={cell} dir="ltr" value={r.size} maxLength={10} onChange={(e) => setRow(r.key, { size: e.target.value })} /></Field>
                  <Field label={t("color")}>
                    <div className="flex items-center gap-1.5">
                      <ColorSwatchPicker
                        value={r.colorHex}
                        onChange={(hex, preset) =>
                          setRows((rs) => {
                            const current = r.color.trim();
                            // Picking a common color renames the row when its name is empty or is itself a common color
                            // (e.g. "black" → "red"); that row becomes another color, so only it changes.
                            if (preset && (!current || (presetByName(current) && presetByName(current)!.key !== preset))) {
                              return rs.map((x) => (x.key === r.key ? { ...x, color: preset, colorHex: hex } : x));
                            }
                            // Same color, other shade (or a name the owner typed himself): one color has one dot, so every row with that name gets it.
                            return rs.map((x) => (x.key === r.key || (current && x.color.trim().toLowerCase() === current.toLowerCase()) ? { ...x, colorHex: hex } : x));
                          })
                        }
                      />
                      <Input
                        className={cn(cell, "min-w-0 flex-1")}
                        value={r.colorDraft ?? showColor(r.color)}
                        maxLength={40}
                        onBlur={() => setRow(r.key, { colorDraft: undefined })}
                        onChange={(e) => {
                          const typed = e.target.value;
                          const key = colorKeyOf(typed);
                          const name = key ?? typed;
                          const known = key ? presetByName(key) : undefined;
                          // Typing a common color name moves the dot to it, unless the owner chose an exact shade of his own.
                          const autoDot = !r.colorHex || COLOR_PRESETS.some((p) => p.hex === r.colorHex.toLowerCase());
                          setRow(r.key, { color: name, colorDraft: typed, ...(known && autoDot ? { colorHex: known.hex } : {}) });
                        }}
                      />
                    </div>
                  </Field>
                  <Field label={t("sku")}><Input className={cell} dir="ltr" value={r.sku} maxLength={40} onChange={(e) => setRow(r.key, { sku: e.target.value })} /></Field>
                  <Field label={t("stockLabel")}><Input className={cell} dir="ltr" inputMode="numeric" value={r.stock} onChange={(e) => setRow(r.key, { stock: e.target.value.replace(/\D/g, "") })} /></Field>
                  <Field label={t("price")}><Input className={cell} dir="ltr" inputMode="numeric" value={r.price} onChange={(e) => setRow(r.key, { price: e.target.value.replace(/\D/g, "") })} /></Field>
                  <Field label={t("compare")}><Input className={cell} dir="ltr" inputMode="numeric" value={r.compare} onChange={(e) => setRow(r.key, { compare: e.target.value.replace(/\D/g, "") })} /></Field>
                  {showCost ? <Field label={t("cost")}><Input className={cell} dir="ltr" inputMode="numeric" value={r.cost} onChange={(e) => setRow(r.key, { cost: e.target.value.replace(/\D/g, "") })} /></Field> : null}
                  <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} aria-label={t("removeVariant")} title={t("removeVariant")} className="grid h-10 place-items-center rounded-full text-destructive hover:bg-destructive/10">
                    <Trash2 className="size-4" />
                  </button>
                  <div className="col-span-full flex items-center gap-2 pb-1">
                    <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">{t("barcode")}</span>
                    <Input className="h-9 min-w-0 flex-1 rounded-lg px-2.5 font-mono text-xs" dir="ltr" value={r.barcode} maxLength={40} placeholder={t("barcodePlaceholder")} onChange={(e) => setRow(r.key, { barcode: e.target.value })} />
                    <button type="button" onClick={() => setScanRow(r.key)} aria-label={t("scanBarcode")} title={t("scanBarcode")} className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary hover:bg-secondary/70">
                      <Camera className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
              {scanRow ? (
                <CameraScanner
                  onCode={(code) => {
                    setRow(scanRow, { barcode: code.replace(/\s+/g, "").toUpperCase() });
                    setScanRow(null);
                  }}
                  onClose={() => setScanRow(null)}
                />
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t("flags")}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <SwitchField name="isPublished" label={t("isPublished")} hint={t("isPublishedHint")} defaultChecked={product?.isPublished ?? false} />
          <SwitchField name="isNew" label={t("isNew")} defaultChecked={product?.isNew ?? false} />
          <div className="space-y-2">
            <label htmlFor="audience" className="text-xs font-semibold text-foreground/80">{t("audience")}</label>
            <select id="audience" name="audience" defaultValue={product?.audience ?? "unisex"} className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm">
              <AudienceOptions />
            </select>
            <p className="text-[11px] text-muted-foreground">{t("audienceHint")}</p>
          </div>
        </CardContent>
      </Card>

      {error ? <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p> : null}
      <div className="sticky bottom-[calc(var(--bottombar-h)+env(safe-area-inset-bottom)+0.5rem)] z-10 flex items-center justify-between gap-3 rounded-full border border-border bg-background/95 p-2 shadow-lg backdrop-blur lg:bottom-4">
        {product && canDelete ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (window.confirm(t("confirmDelete"))) start(async () => { await deleteProductAction(product.id); router.push("/products"); });
            }}
            className="flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="size-4" /> {t("delete")}
          </button>
        ) : <span />}
        <Button type="submit" size="lg" disabled={pending || uploading} className={cn("min-w-40")}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          {pending ? t("saving") : t("save")}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1 md:space-y-0">
      <span className="text-[10px] font-semibold text-muted-foreground md:sr-only">{label}</span>
      {children}
    </label>
  );
}
