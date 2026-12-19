"use client";

import { Check, ClipboardList, Loader2, Minus, Plus, RotateCcw, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { scanFeedback } from "@/components/scan/CameraScanner";
import { ScanField } from "@/components/scan/ScanField";
import { Button } from "@/components/ui/button";
import type { AdminVariantRow } from "@/lib/api/types";
import { colorName } from "@/lib/color-name";
import { countStockAction, findVariantsAction, lookupCodeAction, stockScopeAction } from "@/lib/scan-actions";
import { UnknownCode as LinkUnknown } from "@/components/scan/UnknownCode";

type Category = { id: string; name: string; depth: number };
/** `expected` = the stock shown when this row joined the count; `counted` = undefined until it is scanned or typed. */
type Row = { row: AdminVariantRow; expected: number; counted?: number };
type Session = { scope: string; label: string; rows: Row[]; startedAt: string };
type View = "diff" | "todo" | "all";

const KEY = "stocktake_v1";
const ALL = "all";

/** The count in progress stays in this browser (a reload, a lost connection or a pause loses nothing). */
function load(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Session | null;
    return s && Array.isArray(s.rows) ? s : null;
  } catch {
    return null;
  }
}
function save(s: Session | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    // storage blocked: the count still works while the page stays open
  }
}

export function StockCount({ categories }: { categories: Category[] }) {
  const t = useTranslations("stocktake");
  const ts = useTranslations("scan");
  const tc = useTranslations("colors");
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [scope, setScope] = useState(ALL);
  const [view, setView] = useState<View>("diff");
  const [zeroMissing, setZeroMissing] = useState(false);
  const [unknown, setUnknown] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved count once, after hydration
    setSession(load());
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) save(session);
  }, [session, ready]);

  const update = (fn: (rows: Row[]) => Row[]) => setSession((s) => (s ? { ...s, rows: fn(s.rows) } : s));
  const variantText = (r: AdminVariantRow) => [r.color ? colorName(tc, r.color) : null, r.size || null].filter(Boolean).join(" · ");

  const begin = () =>
    start(async () => {
      setMessage(null);
      const r = await stockScopeAction(scope === ALL ? {} : { categoryId: scope });
      if (!r.ok) return setMessage({ kind: "error", text: t("errors.generic") });
      const label = scope === ALL ? t("scopeAll") : (categories.find((c) => c.id === scope)?.name ?? "");
      setSession({ scope, label, startedAt: new Date().toISOString(), rows: r.data.map((row) => ({ row, expected: row.stock })) });
      setView("todo");
    });

  /** One more piece of this variant; a variant from outside the chosen part joins the count with its current stock. */
  const countOne = (row: AdminVariantRow) =>
    update((rows) => {
      const i = rows.findIndex((x) => x.row.variantId === row.variantId);
      if (i < 0) return [{ row, expected: row.stock, counted: 1 }, ...rows];
      const next = [...rows];
      next[i] = { ...next[i]!, counted: (next[i]!.counted ?? 0) + 1 };
      return next;
    });
  const setCount = (id: string, n: number | undefined) => update((rows) => rows.map((x) => (x.row.variantId === id ? { ...x, counted: n === undefined ? undefined : Math.max(0, Math.min(100000, Math.floor(n) || 0)) } : x)));

  const onCode = (code: string) =>
    start(async () => {
      setMessage(null);
      setUnknown(null);
      const r = await lookupCodeAction(code);
      if (!r.ok) {
        scanFeedback(false);
        return setMessage({ kind: "error", text: t("errors.generic") });
      }
      if (!r.data) {
        scanFeedback(false);
        return setUnknown(code);
      }
      scanFeedback(true);
      setLast(`${r.data.productName} · ${variantText(r.data)}`);
      countOne(r.data);
    });

  const rows = session?.rows ?? [];
  const counted = (x: Row) => x.counted ?? (zeroMissing ? 0 : undefined);
  const totals = (() => {
    let expected = 0, found = 0, missing = 0, extra = 0, done = 0;
    for (const x of rows) {
      const c = x.counted ?? (zeroMissing ? 0 : undefined);
      if (x.counted !== undefined) done++;
      if (c === undefined) continue;
      expected += x.expected;
      found += c;
      missing += Math.max(0, x.expected - c);
      extra += Math.max(0, c - x.expected);
    }
    return { expected, found, missing, extra, done };
  })();

  const shown = rows.filter((x) => (view === "all" ? true : view === "todo" ? x.counted === undefined : x.counted !== undefined && x.counted !== x.expected));

  const apply = () =>
    start(async () => {
      setMessage(null);
      const items = rows.flatMap((x) => {
        const c = counted(x);
        return c === undefined ? [] : [{ variantId: x.row.variantId, expected: x.expected, counted: c }];
      });
      if (!items.length) return setMessage({ kind: "error", text: t("nothingCounted") });
      const r = await countStockAction(items);
      if (!r.ok) return setMessage({ kind: "error", text: t("errors.generic") });
      setSession(null);
      setMessage({ kind: "ok", text: t("applied", { updated: r.data.updated, missing: r.data.missing, extra: r.data.extra }) });
    });

  if (!ready) return null;

  if (!session)
    return (
      <div className="space-y-4">
        {message ? <p className={`rounded-xl p-3 text-sm ${message.kind === "ok" ? "bg-emerald-500/15 text-emerald-300 light:text-emerald-800" : "bg-destructive/15 text-destructive"}`}>{message.text}</p> : null}
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{t("scope")}</span>
            <select value={scope} onChange={(e) => setScope(e.target.value)} className="h-11 w-full rounded-xl border border-border bg-secondary px-3 text-sm">
              <option value={ALL}>{t("scopeAll")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {"  ".repeat(c.depth)}
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-muted-foreground">{t("scopeHint")}</p>
          <Button type="button" onClick={begin} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <ClipboardList />} {t("start")}
          </Button>
        </div>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold">
            {session.label} · {t("progress", { done: totals.done, total: rows.length })}
          </p>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-2"
            onClick={() => {
              if (window.confirm(t("cancelConfirm"))) setSession(null);
            }}
          >
            <RotateCcw className="size-3.5" /> {t("cancel")}
          </button>
        </div>
        <div className="mt-3">
          <ScanField onCode={onCode} last={last} continuous paused={unknown !== null} busy={pending} />
          <p className="mt-2 text-xs text-muted-foreground">{t("scanHint")}</p>
          {pending ? (
            <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> {ts("looking")}
            </p>
          ) : null}
        </div>
        {unknown ? (
          <div className="mt-3">
            <LinkUnknown
              code={unknown}
              onLinked={(row) => {
                setUnknown(null);
                countOne(row);
              }}
              onCancel={() => setUnknown(null)}
            />
          </div>
        ) : null}
        {message ? <p className={`mt-3 rounded-xl p-3 text-sm ${message.kind === "ok" ? "bg-emerald-500/15 text-emerald-300 light:text-emerald-800" : "bg-destructive/15 text-destructive"}`}>{message.text}</p> : null}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            ["expected", totals.expected],
            ["found", totals.found],
            ["missing", totals.missing],
            ["extra", totals.extra],
          ] as const
        ).map(([k, n]) => (
          <div key={k} className="rounded-2xl border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">{t(`totals.${k}`)}</p>
            <p className={`font-display text-2xl ${k === "missing" && n > 0 ? "text-destructive" : k === "extra" && n > 0 ? "text-amber-400 light:text-amber-700" : ""}`}>{n}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2" role="tablist">
        {(["diff", "todo", "all"] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={`rounded-full border px-3 py-1.5 text-sm ${view === v ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
          >
            {t(`views.${v}`)}
          </button>
        ))}
        <ManualAdd onPick={countOne} />
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{t(`empty.${view}`)}</p>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {shown.slice(0, 300).map(({ row, expected, counted: c }) => {
            const diff = c === undefined ? null : c - expected;
            return (
              <li key={row.variantId} className="flex items-center gap-3 p-3">
                {row.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- small thumbnail from the image host
                  <img src={row.image} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="size-11 shrink-0 rounded-lg bg-muted" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{row.productName}</p>
                  <p className="text-xs text-muted-foreground">
                    {variantText(row)} · {t("expected", { n: expected })}
                    {diff !== null && diff !== 0 ? (
                      <span className={`ms-1 font-semibold ${diff < 0 ? "text-destructive" : "text-amber-400 light:text-amber-700"}`}>
                        ({diff > 0 ? `+${diff}` : diff})
                      </span>
                    ) : null}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" aria-label={t("less")} onClick={() => setCount(row.variantId, Math.max(0, (c ?? 0) - 1))} className="grid size-8 place-items-center rounded-full bg-secondary">
                    <Minus className="size-4" />
                  </button>
                  <input
                    inputMode="numeric"
                    aria-label={t("counted")}
                    placeholder="–"
                    value={c ?? ""}
                    onChange={(e) => setCount(row.variantId, e.target.value === "" ? undefined : Number(e.target.value.replace(/\D/g, "")))}
                    className="h-8 w-12 rounded-lg bg-secondary text-center text-sm"
                  />
                  <button type="button" aria-label={t("more")} onClick={() => countOne(row)} className="grid size-8 place-items-center rounded-full bg-secondary">
                    <Plus className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {shown.length > 300 ? <p className="text-center text-xs text-muted-foreground">{t("more300", { n: shown.length - 300 })}</p> : null}

      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={zeroMissing} onChange={(e) => setZeroMissing(e.target.checked)} className="mt-0.5 size-4" />
          <span>
            {t("zeroMissing")}
            <span className="block text-xs text-muted-foreground">{t("zeroMissingHint", { n: rows.length - totals.done })}</span>
          </span>
        </label>
        <Button type="button" onClick={apply} disabled={pending} className="w-full sm:w-auto">
          {pending ? <Loader2 className="animate-spin" /> : <Check />} {t("apply")}
        </Button>
        <p className="text-xs text-muted-foreground">{t("applyHint")}</p>
      </div>
    </div>
  );
}

/** Counting a piece that has no label: find it by name and tap its size. */
function ManualAdd({ onPick }: { onPick: (row: AdminVariantRow) => void }) {
  const t = useTranslations("stocktake");
  const tc = useTranslations("colors");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<AdminVariantRow[] | null>(null);
  const [pending, start] = useTransition();
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="ms-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-sm">
        <Search className="size-3.5" /> {t("noLabel")}
      </button>
    );
  return (
    <div className="w-full space-y-2 rounded-2xl border border-border bg-card p-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await findVariantsAction(q);
            setFound(r.ok ? r.data : []);
          });
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchProduct")} className="h-10 flex-1 rounded-xl bg-secondary px-3 text-sm" autoFocus />
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Search />}
        </Button>
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
          {t("close")}
        </Button>
      </form>
      {found ? (
        found.length ? (
          <ul className="max-h-64 divide-y divide-border overflow-auto">
            {found.map((r) => (
              <li key={r.variantId}>
                <button type="button" onClick={() => onPick(r)} className="flex w-full items-center justify-between gap-2 px-1 py-2 text-start text-sm hover:bg-secondary">
                  <span className="truncate">
                    {r.productName} · {[r.color ? colorName(tc, r.color) : null, r.size].filter(Boolean).join(" · ")}
                  </span>
                  <Plus className="size-4 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">{t("nothingFound")}</p>
        )
      ) : null}
    </div>
  );
}
