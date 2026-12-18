"use client";

import { ArrowRight, Link2, Loader2, PackagePlus, Plus, Search, Shirt } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { AdminVariantRow } from "@/lib/api/types";
import { colorKeyFromAnyLanguage } from "@/lib/color-lookup";
import { colorName } from "@/lib/color-name";
import {
  addVariantFromScanAction,
  findVariantsAction,
  linkCodeAction,
  quickCreateProductAction,
  scanCategoriesAction,
  type ScanCategory,
} from "@/lib/scan-actions";

/** The product made or extended last from a scan: the next unknown code offers "another size of it" in one tap. */
type LastProduct = { id: string; name: string; color: string; price: number; costPrice: number | null; categoryId?: string };
const LAST_KEY = "scan_last_product_v1";
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

function readLast(): LastProduct | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_KEY) ?? "null") as LastProduct | null;
    return v && typeof v.id === "string" && typeof v.name === "string" ? v : null;
  } catch {
    return null;
  }
}
function saveLast(v: LastProduct) {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(v));
  } catch {
    /* private window: fine */
  }
}

/** A color typed in any language is stored by its common key ("أحمر" → red), like the product form does. */
const colorKey = (typed: string) => colorKeyFromAnyLanguage(typed) ?? typed.trim();
const toMoney = (s: string) => {
  const n = Math.round(Number(s.replace(/\s/g, "")));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

type Mode = { kind: "choose" } | { kind: "new" } | { kind: "find" } | { kind: "variant"; product: { id: string; name: string }; color: string; price: number | null; costPrice: number | null };

/**
 * A scanned code no product has. Three ways, all without leaving the scan screen:
 * a new product (name, category, color, size, price), a new size / color of a product that exists,
 * or the code linked to a size / color already in the catalog. Next time the code is known.
 */
export function UnknownCode({ code, onLinked, onCancel }: { code: string; onLinked: (row: AdminVariantRow) => void; onCancel: () => void }) {
  const t = useTranslations("scan");
  const tq = useTranslations("quickProduct");
  const tc = useTranslations("colors");
  const tcommon = useTranslations("common");
  const [mode, setMode] = useState<Mode>({ kind: "choose" });
  const [last, setLast] = useState<LastProduct | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this browser after hydration
    setLast(readLast());
  }, []);

  const done = (row: AdminVariantRow, remember: LastProduct) => {
    saveLast(remember);
    onLinked(row);
  };

  // A window in the middle of the screen; closing it = "cancel" (the scan field gets the focus back).
  return (
    <Sheet open onOpenChange={(v) => (v ? null : onCancel())}>
      <SheetContent closeLabel={tcommon("close")} className="border-amber-500/40">
        <SheetTitle className="pe-10 text-sm font-normal normal-case tracking-normal"><span className="font-semibold">{t("unknown")}</span> <span dir="ltr" className="font-mono">{code}</span></SheetTitle>
        <SheetDescription className="sr-only">{t("unknown")}</SheetDescription>

        {mode.kind === "choose" ? (
          <div className="grid gap-2">
            {last ? (
              <button
                type="button"
                onClick={() => setMode({ kind: "variant", product: { id: last.id, name: last.name }, color: last.color, price: last.price, costPrice: last.costPrice })}
                className="flex items-center gap-3 rounded-xl bg-primary p-3 text-start text-sm font-semibold text-primary-foreground"
              >
                <Shirt className="size-5 shrink-0" />
                <span className="min-w-0 flex-1">
                  {tq("anotherOf")} <span className="block truncate font-normal opacity-90">{last.name}{last.color ? ` · ${colorName(tc, last.color)}` : ""}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 rtl:rotate-180" />
              </button>
            ) : null}
            <button type="button" onClick={() => setMode({ kind: "new" })} className="flex items-center gap-3 rounded-xl bg-card p-3 text-start text-sm hover:bg-secondary">
              <PackagePlus className="size-5 shrink-0 text-ink" />
              <span><span className="font-semibold">{tq("newProduct")}</span><span className="block text-xs text-muted-foreground">{tq("newProductHint")}</span></span>
            </button>
            <button type="button" onClick={() => setMode({ kind: "find" })} className="flex items-center gap-3 rounded-xl bg-card p-3 text-start text-sm hover:bg-secondary">
              <Link2 className="size-5 shrink-0 text-ink" />
              <span><span className="font-semibold">{tq("existing")}</span><span className="block text-xs text-muted-foreground">{tq("existingHint")}</span></span>
            </button>
          </div>
        ) : null}

        {mode.kind === "new" ? (
          <NewProductForm
            code={code}
            defaultCategory={last?.categoryId}
            onDone={(row, p) => done(row, p)}
            onBack={() => setMode({ kind: "choose" })}
          />
        ) : null}

        {mode.kind === "find" ? (
          <FindProduct
            code={code}
            onLinked={(row) => done(row, { id: row.productId, name: row.productName, color: row.color, price: row.price, costPrice: row.costPrice, categoryId: last?.categoryId })}
            onNewVariant={(product, from) => setMode({ kind: "variant", product, color: from.color, price: from.price, costPrice: from.costPrice })}
            onBack={() => setMode({ kind: "choose" })}
          />
        ) : null}

        {mode.kind === "variant" ? (
          <VariantForm
            code={code}
            product={mode.product}
            color={mode.color}
            price={mode.price}
            costPrice={mode.costPrice}
            onDone={(row) => done(row, { id: row.productId, name: row.productName, color: row.color, price: row.price, costPrice: row.costPrice, categoryId: last?.categoryId })}
            onBack={() => setMode({ kind: "choose" })}
          />
        ) : null}

        <button type="button" onClick={onCancel} className="self-start text-xs text-muted-foreground underline underline-offset-2">{t("skip")}</button>
      </SheetContent>
    </Sheet>
  );
}

const field = "h-10 w-full rounded-xl bg-secondary px-3 text-sm";

function errorText(tq: ReturnType<typeof useTranslations>, code: string) {
  if (code === "barcode_taken") return tq("errors.taken");
  if (code === "name_required") return tq("errors.name");
  if (code === "validation_error" || code === "invalid_input" || code === "http_422") return tq("errors.invalid");
  if (code === "no_permission" || code === "http_403") return tq("errors.permission");
  return tq("errors.generic");
}

/** Color + size + price fields shared by both forms. */
function VariantFields({ color, setColor, size, setSize, price, setPrice, cost, setCost }: { color: string; setColor: (v: string) => void; size: string; setSize: (v: string) => void; price: string; setPrice: (v: string) => void; cost: string; setCost: (v: string) => void }) {
  const tq = useTranslations("quickProduct");
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">{tq("color")}</span>
          <input value={color} onChange={(e) => setColor(e.target.value)} placeholder={tq("colorPlaceholder")} className={field} />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">{tq("size")}</span>
          <input value={size} onChange={(e) => setSize(e.target.value)} placeholder="M, 42…" className={field} dir="ltr" required />
        </label>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {SIZES.map((s) => (
          <button key={s} type="button" onClick={() => setSize(s)} className={`h-8 min-w-10 rounded-full px-3 text-xs font-semibold ${size === s ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>{s}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">{tq("price")}</span>
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="numeric" className={field} dir="ltr" required />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">{tq("cost")}</span>
          <input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="numeric" className={field} dir="ltr" />
        </label>
      </div>
    </>
  );
}

function NewProductForm({ code, defaultCategory, onDone, onBack }: { code: string; defaultCategory?: string; onDone: (row: AdminVariantRow, last: LastProduct) => void; onBack: () => void }) {
  const tq = useTranslations("quickProduct");
  const [cats, setCats] = useState<ScanCategory[] | null>(null);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [price, setPrice] = useState("");
  const [cost, setCost] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let live = true;
    void scanCategoriesAction().then((r) => {
      if (!live) return;
      const list = r.ok ? r.data : [];
      setCats(list);
      setCategoryId((c) => c || (defaultCategory && list.some((x) => x.id === defaultCategory) ? defaultCategory : (list[0]?.id ?? "")));
    });
    return () => {
      live = false;
    };
  }, [defaultCategory]);

  const submit = () =>
    start(async () => {
      setError(null);
      const p = toMoney(price);
      if (!name.trim()) return setError(tq("errors.name"));
      if (!categoryId) return setError(tq("errors.category"));
      if (p === null || p <= 0) return setError(tq("errors.price"));
      const c = colorKey(color);
      const r = await quickCreateProductAction({ code, name, categoryId, color: c, size, price: p, costPrice: toMoney(cost) });
      if (!r.ok) return setError(errorText(tq, r.code));
      onDone(r.data.row, { id: r.data.productId, name: name.trim(), color: c, price: p, costPrice: toMoney(cost), categoryId });
    });

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-2.5">
      <p className="text-sm font-semibold">{tq("newProduct")}</p>
      <label className="block space-y-1 text-xs">
        <span className="text-muted-foreground">{tq("name")}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tq("namePlaceholder")} className={field} autoFocus required />
      </label>
      <label className="block space-y-1 text-xs">
        <span className="text-muted-foreground">{tq("category")}</span>
        {cats === null ? (
          <div className={`${field} grid place-items-center`}><Loader2 className="size-4 animate-spin" /></div>
        ) : cats.length ? (
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={field}>
            {cats.map((c) => <option key={c.id} value={c.id}>{"\u00A0\u00A0".repeat(c.depth)}{c.name}</option>)}
          </select>
        ) : (
          <p className="text-destructive">{tq("noCategories")}</p>
        )}
      </label>
      <VariantFields color={color} setColor={setColor} size={size} setSize={setSize} price={price} setPrice={setPrice} cost={cost} setCost={setCost} />
      <p className="text-xs text-muted-foreground">{tq("hiddenNote")}</p>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={pending}>{tq("back")}</Button>
        <Button type="submit" className="flex-1" disabled={pending || !cats?.length}>{pending ? <Loader2 className="animate-spin" /> : <PackagePlus />} {tq("create")}</Button>
      </div>
    </form>
  );
}

function VariantForm({ code, product, color: color0, price: price0, costPrice, onDone, onBack }: { code: string; product: { id: string; name: string }; color: string; price: number | null; costPrice: number | null; onDone: (row: AdminVariantRow) => void; onBack: () => void }) {
  const tq = useTranslations("quickProduct");
  const tc = useTranslations("colors");
  const [color, setColor] = useState(color0 ? colorName(tc, color0) : "");
  const [size, setSize] = useState("");
  const [price, setPrice] = useState(price0 ? String(price0) : "");
  const [cost, setCost] = useState(costPrice ? String(costPrice) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      setError(null);
      const p = toMoney(price);
      if (p === null || p <= 0) return setError(tq("errors.price"));
      const r = await addVariantFromScanAction(product.id, { code, color: colorKey(color), size, price: p, costPrice: toMoney(cost) });
      if (!r.ok) return setError(errorText(tq, r.code));
      onDone(r.data.row);
    });

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-2.5">
      <p className="text-sm"><span className="font-semibold">{tq("newVariantOf")}</span> {product.name}</p>
      <VariantFields color={color} setColor={setColor} size={size} setSize={setSize} price={price} setPrice={setPrice} cost={cost} setCost={setCost} />
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={pending}>{tq("back")}</Button>
        <Button type="submit" className="flex-1" disabled={pending || !size.trim()}>{pending ? <Loader2 className="animate-spin" /> : <Plus />} {tq("addVariant")}</Button>
      </div>
    </form>
  );
}

/** Search the catalog: tap a size / color to link the code to it, or "+" to add a new size / color to that product. */
function FindProduct({ code, onLinked, onNewVariant, onBack }: { code: string; onLinked: (row: AdminVariantRow) => void; onNewVariant: (product: { id: string; name: string }, from: AdminVariantRow) => void; onBack: () => void }) {
  const t = useTranslations("scan");
  const tq = useTranslations("quickProduct");
  const tc = useTranslations("colors");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<AdminVariantRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const search = () =>
    start(async () => {
      const r = await findVariantsAction(q);
      setRows(r.ok ? r.data : []);
    });
  const link = (row: AdminVariantRow) =>
    start(async () => {
      setError(null);
      const r = await linkCodeAction(row.variantId, code);
      if (r.ok) onLinked(r.data);
      else setError(r.code === "barcode_taken" ? t("taken") : r.code === "invalid_barcode" ? t("invalid") : t("linkError"));
    });
  const groups = new Map<string, AdminVariantRow[]>();
  for (const r of rows ?? []) groups.set(r.productId, [...(groups.get(r.productId) ?? []), r]);

  return (
    <div className="space-y-2.5">
      <p className="text-xs text-muted-foreground">{tq("findHint")}</p>
      <form onSubmit={(e) => { e.preventDefault(); search(); }} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchProduct")} className="h-10 flex-1 rounded-xl bg-secondary px-3 text-sm" autoFocus />
        <Button type="submit" variant="outline" disabled={pending || !q.trim()}>{pending ? <Loader2 className="animate-spin" /> : <Search />}</Button>
      </form>
      {rows ? (
        groups.size ? (
          <div className="max-h-80 space-y-2 overflow-auto">
            {[...groups.values()].map((vs) => (
              <div key={vs[0]!.productId} className="rounded-xl bg-card">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 p-2.5">
                  <p className="min-w-0 truncate text-sm font-semibold">{vs[0]!.productName}</p>
                  <button type="button" disabled={pending} onClick={() => onNewVariant({ id: vs[0]!.productId, name: vs[0]!.productName }, vs[0]!)} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold">
                    <Plus className="size-3.5" /> {tq("newSizeColor")}
                  </button>
                </div>
                <ul className="divide-y divide-border/60">
                  {vs.map((r) => (
                    <li key={r.variantId}>
                      <button type="button" disabled={pending} onClick={() => link(r)} className="flex w-full items-center justify-between gap-3 p-2.5 text-start text-sm hover:bg-secondary">
                        <span className="min-w-0 truncate">{[r.color ? colorName(tc, r.color) : null, r.size].filter(Boolean).join(" · ")}</span>
                        <span dir="ltr" className="shrink-0 font-mono text-xs text-muted-foreground">{r.barcode ?? t("noCode")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : <p className="text-xs text-muted-foreground">{t("nothingFound")}</p>
      ) : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Button type="button" variant="outline" onClick={onBack} disabled={pending}>{tq("back")}</Button>
    </div>
  );
}
