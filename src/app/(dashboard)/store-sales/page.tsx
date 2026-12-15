import { ChevronLeft, ChevronRight, Search, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ConfirmSubmit } from "@/components/form/ConfirmSubmit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Locale } from "@/i18n/config";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { colorName } from "@/lib/color-name";
import { formatDZD } from "@/lib/format";
import { ymd } from "@/lib/periods";
import { deleteStoreSaleAction } from "./actions";
import { DayPicker } from "./DayPicker";
import { SaleForm } from "./SaleForm";
import { ScanToSell } from "./ScanToSell";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("storeSales"))("title") };
}

const shiftDay = (d: string, n: number) => new Date(new Date(`${d}T12:00:00Z`).getTime() + n * 864e5).toISOString().slice(0, 10);

export default async function StoreSalesPage({ searchParams }: { searchParams: Promise<{ date?: string; q?: string; product?: string; variant?: string; page?: string }> }) {
  const token = await requireSession();
  const locale = (await getLocale()) as Locale;
  const sp = await searchParams;
  const today = ymd(new Date());
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && sp.date <= today ? sp.date : today;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const picked = sp.product && /^[\w-]{1,64}$/.test(sp.product) ? sp.product : null;
  const scanned = sp.variant && /^[\w-]{1,64}$/.test(sp.variant) ? sp.variant : undefined;
  const page = Math.max(0, Math.min(50, Number(sp.page) || 0));
  const PAGE = 24;
  const [t, tcolors, day, found, grid, chosen] = await Promise.all([
    getTranslations("storeSales"),
    getTranslations("colors"),
    api.listStoreSales(token, date, locale),
    // Products are searched only when the owner types something: nothing else is read.
    q ? api.listVariants(token, { q, limit: 60 }, locale) : Promise.resolve(null),
    // Without a search: one page of products to tap (photo + name), lightweight.
    !q && !picked ? api.listProducts(token, { limit: PAGE, offset: page * PAGE }, locale) : Promise.resolve(null),
    picked ? api.getProduct(token, picked).catch(() => null) : Promise.resolve(null),
  ]);
  const keep = (extra: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    if (date !== today) u.set("date", date);
    for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== "") u.set(k, String(v));
    const qs = u.toString();
    return `/store-sales${qs ? `?${qs}` : ""}`;
  };
  const money = (n: number) => formatDZD(n, locale);
  const nowTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Algiers", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  const timeOf = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Algiers", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
  const dayHref = (d: string, extra = q ? `&q=${encodeURIComponent(q)}` : "") => `/store-sales?date=${d}${extra}`;
  const dayLabel = new Intl.DateTimeFormat(locale === "fr" ? "fr-DZ" : "ar-DZ", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

  // Group the found variants by product.
  const products = new Map<string, { name: string; image: string | null; variants: { variantId: string; color: string; size: string; stock: number; price: number }[] }>();
  for (const v of found?.items ?? []) {
    const p = products.get(v.productId) ?? { name: v.productName, image: v.image, variants: [] };
    p.variants.push({ variantId: v.variantId, color: v.color, size: v.size, stock: v.stock, price: v.price });
    products.set(v.productId, p);
  }
  if (chosen) {
    products.set(chosen.id, {
      name: (chosen.name as Record<string, string | undefined>)[locale] || chosen.name.ar || chosen.slug,
      image: chosen.images[0]?.url ?? null,
      variants: chosen.variants.map((v) => ({ variantId: v.id, color: v.color, size: v.size, stock: v.stock, price: v.price })),
    });
  }
  const allColors = [...(found?.items ?? []).map((v) => v.color), ...(chosen?.variants ?? []).map((v) => v.color)];
  const colorLabels = Object.fromEntries([...new Set(allColors.filter(Boolean))].map((c) => [c, colorName(tcolors, c)]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("record")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ScanToSell date={date !== today ? date : null} />
          <form method="get" className="flex gap-2">
            {date !== today ? <input type="hidden" name="date" value={date} /> : null}
            <Input name="q" type="search" defaultValue={q} placeholder={t("searchPlaceholder")} aria-label={t("searchPlaceholder")} />
            <button type="submit" className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-paper" aria-label={t("search")}>
              <Search className="size-4" />
            </button>
          </form>
          {date !== today ? <p className="text-xs text-amber-500">{t("pastDayHint", { day: dayLabel })}</p> : null}
          {found && products.size === 0 ? <p className="text-sm text-muted-foreground">{t("noResults")}</p> : null}
          {[...products].map(([id, p]) => (
            <div key={id} className="space-y-3 rounded-2xl border border-border/60 p-3">
              <div className="flex items-center gap-3">
                <Thumb src={p.image} />
                <p className="label min-w-0 flex-1 truncate">{p.name}</p>
              </div>
              <SaleForm key={`${id}-${scanned ?? ""}`} variants={p.variants} initialVariant={id === picked ? scanned : undefined} date={date} defaultTime={date === today ? nowTime : "12:00"} colorLabels={colorLabels} />
            </div>
          ))}
          {chosen || q ? (
            <Link href={keep({})} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
              <ChevronRight className="size-3.5 ltr:rotate-180" /> {t("backToList")}
            </Link>
          ) : null}
          {grid ? (
            <>
              <p className="text-xs text-muted-foreground">{t("pickHint")}</p>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {grid.items.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={keep({ product: p.id })}
                      className={`block rounded-2xl border border-border/60 p-1.5 transition hover:border-foreground/40 active:scale-[0.97] ${p.totalStock === 0 ? "opacity-45" : ""}`}
                    >
                      <span className="grid aspect-square place-items-center overflow-hidden rounded-xl bg-secondary">
                        {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails */}
                        {p.image ? <img src={p.image} alt="" className="size-full object-contain p-1" /> : null}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-[11px] font-medium leading-tight">{p.name}</span>
                      <span className="block text-[10px] text-muted-foreground">{p.totalStock === 0 ? t("soldOut") : t("left", { count: p.totalStock })}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {grid.items.length === 0 ? <p className="text-sm text-muted-foreground">{t("noProducts")}</p> : null}
              <div className="flex justify-between text-xs">
                {page > 0 ? <Link href={keep({ page: page - 1 || undefined })} className="rounded-full border border-border px-4 py-1.5">{t("prevPage")}</Link> : <span />}
                {(page + 1) * PAGE < grid.total ? <Link href={keep({ page: page + 1 })} className="rounded-full border border-border px-4 py-1.5">{t("nextPage")}</Link> : null}
              </div>
            </>
          ) : null}
          {picked && !chosen ? <p className="text-sm text-muted-foreground">{t("noResults")}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("daySales")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Link href={dayHref(shiftDay(date, -1))} className="grid size-9 place-items-center rounded-full border border-border" aria-label={t("prevDay")}>
              <ChevronRight className="size-4 ltr:rotate-180" />
            </Link>
            <DayPicker date={date} max={today} q={q} label={t("day")} />
            {date < today ? (
              <Link href={dayHref(shiftDay(date, 1))} className="grid size-9 place-items-center rounded-full border border-border" aria-label={t("nextDay")}>
                <ChevronLeft className="size-4 ltr:rotate-180" />
              </Link>
            ) : null}
          </div>
          <p className="text-sm font-medium">{date === today ? t("today") : dayLabel}</p>
          <div className="grid grid-cols-3 gap-2">
            <Stat label={t("totalAmount")} value={money(day.totals.amount)} />
            <Stat label={t("totalUnits")} value={String(day.totals.units)} />
            <Stat label={t("totalEntries")} value={String(day.totals.entries)} />
          </div>
          {day.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {day.items.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="w-11 shrink-0 text-center text-xs font-semibold tabular-nums" dir="ltr">{timeOf(s.soldAt)}</span>
                  <Thumb src={s.image} />
                  <div className="min-w-0 flex-1">
                    <p className="label truncate">{s.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {[s.color ? colorName(tcolors, s.color) : null, s.size || null].filter(Boolean).join(" · ")}
                      {" · "}
                      <span dir="ltr">{s.quantity} × {money(s.unitPrice)}</span>
                    </p>
                    {s.note ? <p className="truncate text-[11px] text-muted-foreground">{s.note}</p> : null}
                  </div>
                  <p className="text-sm font-semibold">{money(s.total)}</p>
                  <form action={deleteStoreSaleAction.bind(null, s.id)}>
                    <ConfirmSubmit message={t("confirmDelete")} aria-label={t("delete")} className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-red-400">
                      <Trash2 className="size-4" />
                    </ConfirmSubmit>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-muted-foreground">{t("profitHint")}</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-secondary/70 px-3 py-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function Thumb({ src }: { src: string | null }) {
  return (
    <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary p-1">
      {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails */}
      {src ? <img src={src} alt="" className="size-full object-contain" /> : null}
    </span>
  );
}
