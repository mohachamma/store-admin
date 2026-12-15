"use client";

import { Check, Loader2, Minus, Plus, Search, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { scanFeedback } from "@/components/scan/CameraScanner";
import { ScanField } from "@/components/scan/ScanField";
import { Button } from "@/components/ui/button";
import type { AdminVariantRow } from "@/lib/api/types";
import { colorName } from "@/lib/color-name";
import { findVariantsAction, linkCodeAction, lookupCodeAction, receiveAction } from "@/lib/scan-actions";

type Line = { row: AdminVariantRow; qty: number };
const KEY = "receive_lines_v1";

/** Lines are kept in this browser until they are added to the stock (a reload or a lost connection loses nothing). */
function load(): Line[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Line[];
    return Array.isArray(v) ? v.filter((l) => l?.row?.variantId && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function ReceiveBoard() {
  const t = useTranslations("receive");
  const ts = useTranslations("scan");
  const tc = useTranslations("colors");
  const [lines, setLines] = useState<Line[]>([]);
  const [ready, setReady] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const [unknown, setUnknown] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this browser after hydration
    setLines(load());
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      /* private window: the list just isn't kept */
    }
  }, [lines, ready]);

  const add = (row: AdminVariantRow, n = 1) =>
    setLines((ls) => {
      const i = ls.findIndex((l) => l.row.variantId === row.variantId);
      if (i < 0) return [{ row, qty: n }, ...ls];
      const copy = [...ls];
      copy[i] = { row, qty: Math.min(10000, copy[i]!.qty + n) };
      // the line just scanned goes on top
      return [copy[i]!, ...copy.filter((_, k) => k !== i)];
    });

  const onCode = (code: string) => {
    setMessage(null);
    setLast(code);
    start(async () => {
      const r = await lookupCodeAction(code);
      if (!r.ok) return setMessage({ kind: "error", text: t("errors.generic") });
      if (!r.data) {
        scanFeedback(false);
        setUnknown(code);
        return;
      }
      setUnknown(null);
      add(r.data);
    });
  };

  const units = lines.reduce((a, l) => a + l.qty, 0);
  const commit = () =>
    start(async () => {
      const r = await receiveAction(lines.map((l) => ({ variantId: l.row.variantId, quantity: l.qty })));
      if (!r.ok) return setMessage({ kind: "error", text: t("errors.generic") });
      setLines([]);
      setLast(null);
      setMessage({ kind: "ok", text: t("done", { units: r.data.units, products: r.data.updated }) });
    });

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--radius-card)] border border-border/60 bg-card p-4 shadow-[var(--shadow-card)] backdrop-blur-xl">
        <ScanField onCode={onCode} continuous last={last} />
        <p className="mt-2 text-xs text-muted-foreground">{ts("hint")}</p>
        {pending ? <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> {ts("looking")}</p> : null}
      </div>

      {unknown ? <LinkUnknown code={unknown} onLinked={(row) => { setUnknown(null); add(row); }} onCancel={() => setUnknown(null)} /> : null}

      {message ? (
        <p role={message.kind === "ok" ? "status" : "alert"} className={message.kind === "ok" ? "rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-400 light:text-emerald-700" : "rounded-xl bg-destructive/10 p-3 text-sm text-destructive"}>
          {message.text}
        </p>
      ) : null}

      {lines.length ? (
        <div className="rounded-[var(--radius-card)] border border-border/60 bg-card shadow-[var(--shadow-card)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 p-4">
            <p className="text-sm font-semibold">{t("list", { lines: lines.length, units })}</p>
            <button type="button" onClick={() => setLines([])} className="text-xs text-muted-foreground underline underline-offset-2">{t("clear")}</button>
          </div>
          <ul className="divide-y divide-border/60">
            {lines.map(({ row, qty }) => (
              <li key={row.variantId} className="flex items-center gap-3 p-3">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-secondary">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails from our own image host, like the other lists */}
                  {row.image ? <img src={row.image} alt="" className="size-full object-contain" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{row.productName}</p>
                  <p className="text-xs text-muted-foreground">{[row.color ? colorName(tc, row.color) : null, row.size].filter(Boolean).join(" · ")} — {t("stockNow", { n: row.stock })} → <span className="text-foreground">{row.stock + qty}</span></p>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label={t("less")} onClick={() => setLines((ls) => ls.map((l) => (l.row.variantId === row.variantId ? { ...l, qty: Math.max(1, l.qty - 1) } : l)))} className="grid size-8 place-items-center rounded-full bg-secondary"><Minus className="size-3.5" /></button>
                  <input
                    aria-label={t("qty")}
                    value={qty}
                    inputMode="numeric"
                    onChange={(e) => {
                      const n = Math.max(1, Math.min(10000, Math.floor(Number(e.target.value) || 1)));
                      setLines((ls) => ls.map((l) => (l.row.variantId === row.variantId ? { ...l, qty: n } : l)));
                    }}
                    className="h-8 w-12 rounded-lg bg-secondary text-center text-sm"
                    dir="ltr"
                  />
                  <button type="button" aria-label={t("more")} onClick={() => add(row)} className="grid size-8 place-items-center rounded-full bg-secondary"><Plus className="size-3.5" /></button>
                  <button type="button" aria-label={t("remove")} onClick={() => setLines((ls) => ls.filter((l) => l.row.variantId !== row.variantId))} className="ms-1 grid size-8 place-items-center rounded-full text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
                </div>
              </li>
            ))}
          </ul>
          <div className="p-4">
            <Button type="button" className="w-full" disabled={pending} onClick={commit}>
              {pending ? <Loader2 className="animate-spin" /> : <Check />} {t("commit", { units })}
            </Button>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{t("empty")}</p>
      )}
    </div>
  );
}

/** A code no product has: find the right product + size + color and link the code to it (next time it is known). */
export function LinkUnknown({ code, onLinked, onCancel }: { code: string; onLinked: (row: AdminVariantRow) => void; onCancel: () => void }) {
  const t = useTranslations("scan");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<AdminVariantRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const search = () => start(async () => {
    const r = await findVariantsAction(q);
    setRows(r.ok ? r.data : []);
  });
  const link = (row: AdminVariantRow) => start(async () => {
    setError(null);
    const r = await linkCodeAction(row.variantId, code);
    if (r.ok) onLinked(r.data);
    else setError(r.code === "barcode_taken" ? t("taken") : r.code === "invalid_barcode" ? t("invalid") : t("linkError"));
  });
  return (
    <div className="space-y-3 rounded-[var(--radius-card)] border border-amber-500/40 bg-amber-500/5 p-4">
      <p className="text-sm"><span className="font-semibold">{t("unknown")}</span> <span dir="ltr" className="font-mono">{code}</span></p>
      <p className="text-xs text-muted-foreground">{t("unknownHint")}</p>
      <form onSubmit={(e) => { e.preventDefault(); search(); }} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchProduct")} className="h-10 flex-1 rounded-xl bg-secondary px-3 text-sm" autoFocus />
        <Button type="submit" variant="outline" disabled={pending || !q.trim()}>{pending ? <Loader2 className="animate-spin" /> : <Search />}</Button>
      </form>
      {rows ? (
        rows.length ? (
          <ul className="max-h-72 divide-y divide-border/60 overflow-auto rounded-xl bg-card">
            {rows.map((r) => (
              <li key={r.variantId}>
                <button type="button" disabled={pending} onClick={() => link(r)} className="flex w-full items-center justify-between gap-3 p-3 text-start text-sm hover:bg-secondary">
                  <span className="min-w-0 truncate">{r.productName} — {[r.color, r.size].filter(Boolean).join(" · ")}</span>
                  <span dir="ltr" className="shrink-0 font-mono text-xs text-muted-foreground">{r.barcode ?? t("noCode")}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="text-xs text-muted-foreground">{t("nothingFound")}</p>
      ) : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <button type="button" onClick={onCancel} className="text-xs text-muted-foreground underline underline-offset-2">{t("skip")}</button>
    </div>
  );
}
