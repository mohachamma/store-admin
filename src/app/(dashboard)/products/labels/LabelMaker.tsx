"use client";

import { FileDown, Loader2, Printer, Search, Share } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Barcode } from "@/components/scan/Barcode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Locale } from "@/i18n/config";
import type { AdminVariantRow } from "@/lib/api/types";
import { colorName } from "@/lib/color-name";
import { formatDZD } from "@/lib/format";
import { labelsPdf } from "@/lib/labels-pdf";
import { assignCodesAction, labelVariantsAction } from "@/lib/scan-actions";

type Size = "roll" | "a4";
const MAX_LABELS = 500;

export function LabelMaker({ initial, storeName, locale }: { initial: AdminVariantRow[]; storeName: string; locale: string }) {
  const t = useTranslations("labels");
  const tc = useTranslations("colors");
  const [rows, setRows] = useState<AdminVariantRow[]>(initial);
  const [copies, setCopies] = useState<Record<string, number>>(() => Object.fromEntries(initial.map((r) => [r.variantId, 1])));
  const [q, setQ] = useState("");
  const [size, setSize] = useState<Size>("roll");
  const [showPrice, setShowPrice] = useState(true);
  const [showName, setShowName] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searching, startSearch] = useTransition();
  const [printing, startPrint] = useTransition();
  const [making, startPdf] = useTransition();
  // The PDF made for these exact choices (copies, paper, name, price); any change asks for a new one.
  const [pdf, setPdf] = useState<{ file: File; sig: string } | null>(null);

  const search = () =>
    startSearch(async () => {
      setError(null);
      const r = await labelVariantsAction(q);
      if (!r.ok) return setError(t("errors.generic"));
      // Rows already chosen stay; the new results come after them.
      setRows((old) => {
        const kept = old.filter((o) => (copies[o.variantId] ?? 0) > 0);
        const ids = new Set(kept.map((k) => k.variantId));
        return [...kept, ...r.data.filter((d) => !ids.has(d.variantId))];
      });
    });

  const chosen = rows.filter((r) => (copies[r.variantId] ?? 0) > 0);
  const needsCodes = chosen.some((r) => !r.barcode);
  const total = chosen.reduce((s, r) => s + (copies[r.variantId] ?? 0), 0);
  const setCopy = (id: string, n: number) => setCopies((c) => ({ ...c, [id]: Math.max(0, Math.min(MAX_LABELS, Math.floor(n) || 0)) }));

  // Opens the print sheet. It must run straight from a tap: iPhones ignore
  // window.print() once an await has passed, and some installed (home-screen)
  // apps never open it, so a note explains what to do when nothing came up.
  const openPrint = () => {
    setError(null);
    let opened = false;
    const seen = () => (opened = true);
    window.addEventListener("beforeprint", seen, { once: true });
    window.print();
    window.setTimeout(() => {
      window.removeEventListener("beforeprint", seen);
      if (!opened) setError(t("printBlocked"));
    }, 1500);
  };

  const print = () => {
    const missing = chosen.filter((r) => !r.barcode).map((r) => r.variantId);
    if (!missing.length) return openPrint();
    // New codes first; the button then reads "Print now" for a second tap.
    startPrint(async () => {
      setError(null);
      const r = await assignCodesAction(missing);
      if (!r.ok) return setError(t("errors.generic"));
      setRows((old) => old.map((o) => (r.data[o.variantId] ? { ...o, barcode: r.data[o.variantId] } : o)));
    });
  };

  const sig = JSON.stringify([size, showName, showPrice, chosen.map((r) => [r.variantId, r.barcode, copies[r.variantId]])]);
  const readyPdf = pdf && pdf.sig === sig ? pdf.file : null;

  // Step 1: codes for the sizes that have none, then the file (no tap needed in between).
  const makePdf = () =>
    startPdf(async () => {
      setError(null);
      let list = chosen;
      const missing = list.filter((r) => !r.barcode).map((r) => r.variantId);
      if (missing.length) {
        const r = await assignCodesAction(missing);
        if (!r.ok) return setError(t("errors.generic"));
        list = list.map((o) => (r.data[o.variantId] ? { ...o, barcode: r.data[o.variantId]! } : o));
        setRows((old) => old.map((o) => (r.data[o.variantId] ? { ...o, barcode: r.data[o.variantId] } : o)));
      }
      try {
        const blob = await labelsPdf(
          list.flatMap((r) =>
            Array.from({ length: copies[r.variantId] ?? 0 }, () => ({
              key: r.variantId,
              name: showName ? `${storeName} · ${r.productName}` : null,
              variant: variantText(r),
              code: r.barcode,
              price: showPrice ? formatDZD(r.price, locale as Locale) : null,
            })),
          ),
          size,
        );
        const file = new File([blob], `labels-${new Date().toISOString().slice(0, 10)}.pdf`, { type: "application/pdf" });
        setPdf({ file, sig: JSON.stringify([size, showName, showPrice, list.map((r) => [r.variantId, r.barcode, copies[r.variantId]])]) });
      } catch {
        setError(t("pdfError"));
      }
    });

  // Step 2, straight from a tap (iPhones only open the share sheet from a tap): share sheet → Print / save, else a download.
  const openPdf = async (file: File) => {
    setError(null);
    if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.target = "_blank";
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const labels = chosen.flatMap((r) => Array.from({ length: copies[r.variantId] ?? 0 }, (_, i) => ({ row: r, key: `${r.variantId}-${i}` })));
  const variantText = (r: AdminVariantRow) => [r.color ? colorName(tc, r.color) : null, r.size || null].filter(Boolean).join(" · ");

  return (
    <>
      <style>
        {`@page { ${size === "roll" ? "size: 50mm 30mm; margin: 0" : "size: A4; margin: 8mm 4mm"} }
@media print { html, body, .bg-background { background: #fff !important; } main { padding: 0 !important; } main > div { max-width: none !important; } }`}
      </style>
      <div className="space-y-4 print:hidden">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
        >
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} aria-label={t("searchPlaceholder")} className="flex-1" />
          <Button type="submit" variant="outline" disabled={searching}>
            {searching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            {t("search")}
          </Button>
        </form>

        {rows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {rows.map((r) => (
              <li key={r.variantId} className="flex items-center gap-3 p-3">
                {r.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- small thumbnail from the image host
                  <img src={r.image} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="size-11 shrink-0 rounded-lg bg-muted" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{r.productName}</p>
                  <p className="text-xs text-muted-foreground">
                    {variantText(r)} · {t("stock", { n: r.stock })}
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground">{r.barcode ?? t("newCode")}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={MAX_LABELS}
                    value={copies[r.variantId] ?? 0}
                    onChange={(e) => setCopy(r.variantId, Number(e.target.value))}
                    aria-label={t("copies")}
                    className="h-9 w-20 text-center"
                  />
                  {r.stock > 0 && (
                    <button type="button" className="text-[11px] text-muted-foreground underline" onClick={() => setCopy(r.variantId, r.stock)}>
                      {t("asStock")}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-2 text-sm font-medium">{t("size")}</legend>
            {(["roll", "a4"] as const).map((s) => (
              <label key={s} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${size === s ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
                <input type="radio" name="size" value={s} checked={size === s} onChange={() => setSize(s)} className="sr-only" />
                {t(`sizes.${s}`)}
              </label>
            ))}
          </fieldset>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} className="size-4" />
            {t("showName")}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showPrice} onChange={(e) => setShowPrice(e.target.checked)} className="size-4" />
            {t("showPrice")}
          </label>
          <p className="text-xs text-muted-foreground">{t("hint")}</p>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="button" onClick={print} disabled={printing || total === 0 || total > MAX_LABELS} className="w-full sm:w-auto">
            {printing ? <Loader2 className="size-4 animate-spin" /> : <Printer className="size-4" />}
            {needsCodes ? t("print", { n: total }) : t("printNow", { n: total })}
          </Button>
          {readyPdf ? (
            <Button type="button" variant="outline" onClick={() => void openPdf(readyPdf)} className="w-full sm:ms-2 sm:w-auto">
              <Share className="size-4" /> {t("pdfOpen", { n: total })}
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={makePdf} disabled={making || printing || total === 0 || total > MAX_LABELS} className="w-full sm:ms-2 sm:w-auto">
              {making ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
              {making ? t("pdfMaking") : t("pdf")}
            </Button>
          )}
          <p className="text-xs text-muted-foreground">{t("pdfHint")}</p>
          {total > MAX_LABELS && <p className="text-sm text-destructive">{t("tooMany", { max: MAX_LABELS })}</p>}
        </div>
      </div>

      {/* Only this part is printed. */}
      <div aria-hidden className={`hidden print:!mt-0 print:block ${size === "a4" ? "print:grid print:grid-cols-3 print:gap-0" : ""}`} dir="ltr">
        {labels.map(({ row, key }, i) => (
          <div
            key={key}
            className="flex flex-col items-center justify-center overflow-hidden bg-white px-[2mm] text-center text-black"
            style={size === "roll" ? { width: "50mm", height: "30mm", breakBefore: i > 0 ? "page" : "auto" } : { width: "67mm", height: "35mm", breakInside: "avoid" }}
          >
            {showName && <p className="w-full truncate text-[7pt] font-semibold leading-tight">{storeName} · {row.productName}</p>}
            <p className="w-full truncate text-[7pt] leading-tight" dir="auto">{variantText(row)}</p>
            {row.barcode && <Barcode code={row.barcode} className="my-[0.8mm] h-[11mm] w-full" />}
            <p className="font-mono text-[7pt] leading-none tracking-wider">{row.barcode}</p>
            {showPrice && <p className="mt-[0.6mm] text-[9pt] font-bold leading-none">{formatDZD(row.price, locale as Locale)}</p>}
          </div>
        ))}
      </div>
    </>
  );
}
