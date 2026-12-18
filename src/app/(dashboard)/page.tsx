import { can, getAccess } from "@/lib/access";
import { ArrowUpRight, ChevronDown, PackagePlus, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Sparkbars } from "@/components/overview/Sparkbars";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LazySection } from "@/components/ui/lazy-section";
import type { Locale } from "@/i18n/config";
import { api, type OrderStatus } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { colorName } from "@/lib/color-name";
import { formatDZD } from "@/lib/format";
import { rangeOf, ymd, type Period } from "@/lib/periods";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("overview"))("title") };
}

const statusOrder: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled", "returned"];
const statusColor: Record<OrderStatus, string> = {
  pending: "bg-amber-400",
  confirmed: "bg-sky-400",
  shipped: "bg-violet-400",
  delivered: "bg-emerald-400",
  cancelled: "bg-stone-500",
  returned: "bg-red-400",
};

const PROFIT_PERIODS = ["month", "7d", "30d"] as const;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ period?: string; open?: string; product?: string }> }) {
  const token = await requireSession();
  const locale = (await getLocale()) as Locale;
  const sp = await searchParams;
  const period: Period = PROFIT_PERIODS.includes(sp.period as (typeof PROFIT_PERIODS)[number]) ? (sp.period as Period) : "month";
  const range = rangeOf(period, ymd(new Date()));
  const [t, ts, data, profit] = await Promise.all([
    getTranslations("overview"),
    getTranslations("status"),
    // Best sellers and low stock are loaded only when their section is opened (below).
    api.getOverview(token, locale, ""),
    // The profit card is a bonus: if the report fails the rest of the overview still shows.
    (await can("finance")) && !(await getAccess()).ownProductsOnly ? api.getProfit(token, range, locale).catch(() => null) : null,
  ]);
  const totalOrders = statusOrder.reduce((n, s) => n + data.ordersByStatus[s], 0);
  const money = (n: number) => formatDZD(n, locale);
  const base = period === "month" ? "/" : `/?period=${period}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {/* KPI row — the black card mirrors the storefront's black pill CTA. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="col-span-2 blob flex flex-col justify-between gap-4 bg-gradient-to-br from-[#f98b3a] to-[#d4600f] p-6 text-paper shadow-[0_14px_40px_rgb(244_122_32/0.3)] light:bg-none light:bg-ink light:shadow-none">
          <div className="flex items-start justify-between">
            <div>
              <p className="label text-paper/70">
                {t("revenue")} · {t("today")}
              </p>
              <p className="mt-2 font-display text-3xl tracking-wide lg:text-4xl">{money(data.revenue.today)}</p>
            </div>
            <span className="grid size-9 place-items-center rounded-full bg-paper/15">
              <TrendingUp className="size-4" />
            </span>
          </div>
          <Sparkbars values={data.revenueLast7Days} />
        </div>
        <Kpi label={t("newOrdersToday")} value={String(data.newOrdersToday)} hint={t("pendingHint", { count: data.ordersByStatus.pending })} icon={<PackagePlus className="size-4" />} href="/orders?status=pending" />
        <div className="grid gap-3 lg:gap-4">
          <MiniKpi label={t("week")} value={money(data.revenue.week)} />
          <MiniKpi label={t("month")} value={money(data.revenue.month)} />
        </div>
      </div>

      {/* Estimated net profit for the chosen period; the full calculation lives in Finance. */}
      {profit ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("profitTitle")}</CardTitle>
            <Link href={`/profit?period=${period}`} className="text-xs text-muted-foreground hover:text-foreground">
              {t("profitDetails")}
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {PROFIT_PERIODS.map((p) => (
                <Link key={p} href={p === "month" ? "/" : `/?period=${p}`} className={cn("rounded-full border px-4 py-1.5 text-xs font-semibold transition", p === period ? "border-ink bg-ink text-paper" : "border-border hover:border-foreground")}>
                  {t(`period_${p}`)}
                </Link>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <MiniKpi label={t("profitNet")} value={money(profit.netProfit)} />
              <MiniKpi label={t("profitSales")} value={money(profit.delivered.sales)} />
            </div>
            <p className="text-[11px] text-muted-foreground">{t("profitHint")}</p>
          </CardContent>
        </Card>
      ) : null}

      {/* Orders by status */}
      <Card>
        <CardHeader>
          <CardTitle>{t("ordersByStatus")}</CardTitle>
          <Link href="/orders" className="text-xs text-muted-foreground hover:text-foreground">
            {t("viewAll")}
          </Link>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex h-2.5 overflow-hidden rounded-full bg-secondary" aria-hidden>
            {statusOrder.map((s) => (
              <div key={s} className={statusColor[s]} style={{ width: `${(data.ordersByStatus[s] / totalOrders) * 100}%` }} />
            ))}
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {statusOrder.map((s) => (
              <li key={s}>
                <Link href={`/orders?status=${s}`} className="block rounded-2xl bg-secondary/70 px-3 py-2.5 transition hover:bg-secondary active:scale-[0.98]">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className={cn("size-2 rounded-full", statusColor[s])} />
                    {ts(s)}
                  </div>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{data.ordersByStatus[s]}</p>
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Closed by default: nothing is read from the server until the owner opens a section. */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <LazySection id="top" basePath={base} open={sp.open} title={t("topProducts")} hint={t("topHint")}>
          <TopProducts token={token} locale={locale} />
        </LazySection>
        <LazySection id="stock" basePath={base} open={sp.open} title={t("lowStock")} hint={t("lowStockHint")}>
          <LowStock token={token} locale={locale} base={base} selected={sp.product} />
        </LazySection>
      </div>
    </div>
  );
}

async function TopProducts({ token, locale }: { token: string; locale: Locale }) {
  const [t, top] = await Promise.all([getTranslations("overview"), api.getTopProducts(token, locale)]);
  if (top.length === 0) return <p className="text-sm text-muted-foreground">{t("noSales")}</p>;
  return (
    <ul className="divide-y divide-border">
      {top.map((p, i) => (
        <li key={p.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <span className="w-4 text-center text-xs font-semibold text-muted-foreground">{i + 1}</span>
          <Thumb src={p.image} />
          <div className="min-w-0 flex-1">
            <p className="label truncate">{p.name}</p>
            <p className="text-xs text-muted-foreground">{t("sold", { count: p.unitsSold })}</p>
          </div>
          <p className="text-sm font-semibold">{formatDZD(p.revenue, locale)}</p>
        </li>
      ))}
    </ul>
  );
}

/** Product names only; tapping one shows what is left of it (and only then asks the server). */
async function LowStock({ token, locale, base, selected }: { token: string; locale: Locale; base: string; selected?: string }) {
  const [t, products] = await Promise.all([getTranslations("overview"), api.getLowStockProducts(token, locale)]);
  if (products.length === 0) return <p className="text-sm text-muted-foreground">{t("stockOk")}</p>;
  const join = base.includes("?") ? "&" : "?";
  return (
    <ul className="divide-y divide-border">
      {products.map((p) => {
        const isOpen = selected === p.productId;
        return (
          <li key={p.productId} className="py-2 first:pt-0 last:pb-0">
            <Link
              href={isOpen ? `${base}${join}open=stock` : `${base}${join}open=stock&product=${encodeURIComponent(p.productId)}`}
              scroll={false}
              aria-expanded={isOpen}
              className="flex items-center gap-3 rounded-xl py-1 transition hover:bg-secondary/60"
            >
              <Thumb src={p.image} />
              <div className="min-w-0 flex-1">
                <p className="label truncate">{p.name}</p>
                <p className="text-xs text-muted-foreground">
                  {p.soldOutVariants > 0 ? t("soldOutCount", { count: p.soldOutVariants }) : t("lowCount", { count: p.lowVariants })}
                </p>
              </div>
              <Badge variant={p.minStock === 0 ? "danger" : "warning"}>{p.minStock === 0 ? t("outOfStock") : t("left", { count: p.minStock })}</Badge>
              <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", isOpen && "rotate-180")} />
            </Link>
            {isOpen ? <StockLeftList token={token} productId={p.productId} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

async function StockLeftList({ token, productId }: { token: string; productId: string }) {
  const [t, tcolors, rows] = await Promise.all([getTranslations("overview"), getTranslations("colors"), api.getStockLeft(token, productId)]);
  const byColor = new Map<string, typeof rows>();
  for (const r of rows) byColor.set(r.color, [...(byColor.get(r.color) ?? []), r]);
  return (
    <div className="mt-2 space-y-2 rounded-2xl bg-secondary/60 p-3">
      {[...byColor].map(([color, vs]) => (
        <div key={color}>
          {color ? <p className="mb-1.5 text-xs font-semibold">{colorName(tcolors, color)}</p> : null}
          <ul className="flex flex-wrap gap-1.5">
            {vs.map((v) => (
              <li
                key={v.variantId}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs tabular-nums",
                  v.stock === 0 ? "border-red-400/50 text-red-400 line-through" : v.stock <= 3 ? "border-amber-400/60 text-amber-500" : "border-border",
                )}
                title={t("left", { count: v.stock })}
              >
                {v.size} · {v.stock}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Kpi({ label, value, hint, icon, href }: { label: string; value: string; hint: string; icon: React.ReactNode; href: string }) {
  return (
    <Link href={href} className="group blob flex flex-col justify-between gap-3 bg-card p-6 shadow-[var(--shadow-card)] backdrop-blur-xl transition hover:-translate-y-0.5 light:bg-secondary">
      <div className="flex items-start justify-between gap-2">
        <p className="label leading-snug text-muted-foreground">{label}</p>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gold-soft text-gold">{icon}</span>
      </div>
      <div>
        <p className="font-display text-4xl">{value}</p>
        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
          {hint}
          <ArrowUpRight className="size-3 rtl:-scale-x-100" />
        </p>
      </div>
    </Link>
  );
}

function MiniKpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-card px-5 py-3 shadow-[var(--shadow-card)] backdrop-blur-xl light:border light:border-border">
      <p className="label text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function Thumb({ src }: { src: string }) {
  return (
    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary p-1.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- small placeholder thumbnails; switch to next/image with real photos */}
      <img src={src} alt="" className="size-full object-contain" />
    </span>
  );
}
