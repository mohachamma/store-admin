import { ArrowDownRight, ArrowUpRight, Eye, Globe, MonitorSmartphone, Search, ShieldCheck, ShoppingBag, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/config";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { PERIODS, rangeOf, ymd, type Period } from "@/lib/periods";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("analytics"))("title") };
}

/** Platform names as their owners write them; other sources are shown as the site name. */
const SOURCE_NAMES: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", google: "Google", bing: "Bing", youtube: "YouTube", whatsapp: "WhatsApp", x: "X (Twitter)", snapchat: "Snapchat", telegram: "Telegram" };
/** Each language in its own words (as in the storefront's language switcher). */
const LANGUAGE_NAMES: Record<string, string> = { ar: "العربية", fr: "Français", en: "English" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ period?: string; from?: string; to?: string }> }) {
  const token = await requireSession();
  const locale = (await getLocale()) as Locale;
  const sp = await searchParams;
  const today = ymd(new Date());
  const period: Period = PERIODS.includes(sp.period as Period) ? (sp.period as Period) : "30d";
  const range = rangeOf(period, today, sp.from, sp.to);
  const [t, report] = await Promise.all([getTranslations("analytics"), api.getAnalytics(token, range, locale)]);
  const nf = new Intl.NumberFormat(locale === "ar" ? "ar-DZ-u-nu-latn" : "fr-DZ");
  const n = (x: number) => nf.format(x);
  const { totals, previous, funnel } = report;
  const empty = totals.visitors === 0 && totals.views === 0;

  const steps = [
    { label: t("stepVisitors"), value: funnel.visitors },
    { label: t("stepProduct"), value: funnel.productViewers },
    { label: t("stepCart"), value: funnel.cartAdders },
    { label: t("stepCheckout"), value: funnel.checkoutStarters },
    { label: t("stepOrders"), value: funnel.orders },
  ];
  const href = (p: Period) => `/analytics?period=${p}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {/* Period */}
      <div className="space-y-3">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {PERIODS.filter((p) => p !== "custom").map((p) => (
            <Link key={p} href={href(p)} className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition", p === period ? "border-ink bg-ink text-paper" : "border-border hover:border-foreground")}>
              {t(`period.${p}`)}
            </Link>
          ))}
        </div>
        <form method="get" className="flex flex-wrap items-center gap-2 text-xs">
          <input type="hidden" name="period" value="custom" />
          <input type="date" name="from" dir="ltr" defaultValue={range.from} aria-label={t("from")} className="h-9 rounded-full border border-border bg-transparent px-3" />
          <span className="text-muted-foreground">→</span>
          <input type="date" name="to" dir="ltr" defaultValue={range.to} aria-label={t("to")} className="h-9 rounded-full border border-border bg-transparent px-3" />
          <button type="submit" className={cn("h-9 rounded-full border px-4 font-semibold transition", period === "custom" ? "border-ink bg-ink text-paper" : "border-border hover:border-foreground")}>
            {t("period.custom")}
          </button>
        </form>
      </div>

      {empty ? (
        <Card>
          <CardContent className="space-y-2 py-10 text-center">
            <Users className="mx-auto size-8 text-muted-foreground" />
            <p className="font-semibold">{t("empty")}</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">{t("emptyHint")}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Headline numbers */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <div className="blob col-span-2 flex flex-col justify-between gap-3 bg-gradient-to-br from-[#f98b3a] to-[#d4600f] p-6 text-paper shadow-[0_14px_40px_rgb(244_122_32/0.3)] light:bg-none light:bg-ink light:shadow-none lg:col-span-1">
              <p className="label opacity-70">{t("visitors")}</p>
              <p className="font-display text-4xl tabular-nums" dir="ltr">{n(totals.visitors)}</p>
              <Delta now={totals.visitors} before={previous.visitors} text={previous.visitors ? t("vsPrevious", { n: n(previous.visitors) }) : t("noPrevious")} />
            </div>
            <Mini label={t("views")} value={n(totals.views)} sub={previous.views ? <Delta now={totals.views} before={previous.views} text={t("vsPrevious", { n: n(previous.views) })} /> : null} />
            <Mini label={t("orders")} value={n(totals.orders)} sub={previous.orders ? <Delta now={totals.orders} before={previous.orders} text={t("vsPrevious", { n: n(previous.orders) })} /> : null} />
            <Mini label={t("conversion")} value={totals.conversionPercent === null ? "—" : `${totals.conversionPercent}%`} sub={<span className="text-xs text-muted-foreground">{t("conversionHint")}</span>} />
          </div>

          {/* Day by day */}
          <Card>
            <CardHeader className="flex-col items-start gap-1">
              <CardTitle className="text-base">{t("daily")}</CardTitle>
              <p className="text-xs text-muted-foreground">{t("dailyHint")}</p>
            </CardHeader>
            <CardContent>
              <DailyBars days={report.daily} n={n} />
            </CardContent>
          </Card>

          {/* Funnel */}
          <Card>
            <CardHeader className="flex-col items-start gap-1">
              <CardTitle className="flex items-center gap-2 text-base"><ShoppingBag className="size-4" /> {t("funnel")}</CardTitle>
              <p className="text-xs text-muted-foreground">{t("funnelHint")}</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {steps.map((s, i) => {
                const top = Math.max(steps[0]!.value, 1);
                const prev = i > 0 ? steps[i - 1]!.value : 0;
                return (
                  <div key={s.label} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium">{s.label}</span>
                      <span className="tabular-nums" dir="ltr">
                        <b>{n(s.value)}</b>
                        {i > 0 && prev > 0 ? <span className="ms-2 text-xs text-muted-foreground">{t("ofPrevious", { pct: Math.round((s.value / prev) * 100) })}</span> : null}
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-secondary">
                      <div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(1.5, (s.value / top) * 100)}%` }} />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Products */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex-col items-start gap-1">
                <CardTitle className="flex items-center gap-2 text-base"><Eye className="size-4" /> {t("products")}</CardTitle>
                <p className="text-xs text-muted-foreground">{t("productsHint")}</p>
              </CardHeader>
              <CardContent>
                {report.products.length ? (
                  <ul className="divide-y divide-border">
                    {report.products.map((p) => {
                      const weak = p.views >= 30 && p.unitsOrdered * 50 < p.views;
                      return (
                        <li key={p.productId} className="flex items-center gap-3 py-2.5">
                          <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-secondary">
                            {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails */}
                            {p.image ? <img src={p.image} alt="" className="size-full object-contain" /> : null}
                          </div>
                          <Link href={`/products/${p.productId}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">{p.name}</Link>
                          <div className="shrink-0 text-end text-xs tabular-nums">
                            <p className="font-semibold">{t("productViews", { n: n(p.views) })}</p>
                            <p className={weak ? "text-amber-500" : "text-muted-foreground"}>{t("productOrdered", { n: n(p.unitsOrdered) })}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">{t("none")}</p>
                )}
              </CardContent>
            </Card>

            <BarList icon={<Globe className="size-4" />} title={t("sources")} rows={report.sources.map((s) => ({ label: s.source === "direct" ? t("direct") : (SOURCE_NAMES[s.source] ?? s.source), value: s.count }))} n={n} empty={t("none")} />
            <BarList icon={<Eye className="size-4" />} title={t("pages")} rows={report.pages.map((p) => ({ label: p.path === "/" ? t("home") : p.path, value: p.count, ltr: p.path !== "/" }))} n={n} empty={t("none")} />
            <BarList icon={<MonitorSmartphone className="size-4" />} title={t("devices")} rows={report.devices.map((d) => ({ label: ["mobile", "tablet", "desktop"].includes(d.device) ? t(d.device as "mobile") : d.device, value: d.count }))} n={n} empty={t("none")} />
            <BarList icon={<Globe className="size-4" />} title={t("locales")} rows={report.locales.map((l) => ({ label: LANGUAGE_NAMES[l.locale] ?? l.locale, value: l.count }))} n={n} empty={t("none")} />
            <BarList icon={<Search className="size-4" />} title={t("searches")} hint={t("searchesHint")} rows={report.searches.map((s) => ({ label: s.query, value: s.count }))} n={n} empty={t("none")} className="lg:col-span-2" />
          </div>
        </>
      )}

      <p className="flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /> {t("privacy")}</p>
    </div>
  );
}

function Delta({ now, before, text }: { now: number; before: number; text: string }) {
  if (!before) return <p className="text-xs opacity-75">{text}</p>;
  const pct = Math.round(((now - before) / before) * 100);
  const Up = pct >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <p className="flex items-center gap-1 text-xs opacity-80">
      <Up className="size-3.5" />
      <span dir="ltr" className="font-semibold">{pct >= 0 ? "+" : ""}{pct}%</span>
      <span className="truncate">{text}</span>
    </p>
  );
}

function Mini({ label, value, sub }: { label: string; value: string; sub?: ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-2 rounded-[var(--radius-card)] bg-card px-5 py-4 shadow-[var(--shadow-card)] backdrop-blur-xl light:border light:border-border">
      <p className="label text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tabular-nums" dir="ltr">{value}</p>
      {sub}
    </div>
  );
}

/** One bar per day (visitors), the day's orders under it; scrolls sideways on a phone when the period is long. */
function DailyBars({ days, n }: { days: { day: string; visitors: number; orders: number }[]; n: (x: number) => string }) {
  const max = Math.max(...days.map((d) => d.visitors), 1);
  const wide = days.length > 31;
  return (
    <div className="no-scrollbar overflow-x-auto" dir="ltr">
      <div className={cn("flex items-end gap-1", wide ? "min-w-[720px]" : "")}>
        {days.map((d) => (
          <div key={d.day} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${d.day} · ${n(d.visitors)} · ${n(d.orders)}`}>
            <div className="flex h-36 w-full items-end">
              <div className="w-full rounded-md bg-ink/80" style={{ height: `${Math.max(2, (d.visitors / max) * 100)}%` }} />
            </div>
            {!wide ? <span className="text-[10px] tabular-nums text-muted-foreground">{d.orders || ""}</span> : null}
            {days.length <= 14 ? <span className="text-[10px] tabular-nums text-muted-foreground">{d.day.slice(8)}</span> : null}
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground tabular-nums">
        <span>{days[0]?.day}</span>
        <span>{days.at(-1)?.day}</span>
      </div>
    </div>
  );
}

function BarList({ icon, title, hint, rows, n, empty, className }: { icon: ReactNode; title: string; hint?: string; rows: { label: string; value: number; ltr?: boolean }[]; n: (x: number) => string; empty: string; className?: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <Card className={className}>
      <CardHeader className="flex-col items-start gap-1">
        <CardTitle className="flex items-center gap-2 text-base">{icon} {title}</CardTitle>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </CardHeader>
      <CardContent>
        {rows.length ? (
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.label} className="relative overflow-hidden rounded-xl px-3 py-2 text-sm">
                <div className="absolute inset-y-0 start-0 rounded-xl bg-ink/15" style={{ width: `${(r.value / max) * 100}%` }} aria-hidden />
                <div className="relative flex items-center justify-between gap-3">
                  <span className="truncate" dir={r.ltr ? "ltr" : undefined}>{r.label}</span>
                  <span className="shrink-0 tabular-nums" dir="ltr">
                    <b>{n(r.value)}</b> <span className="text-xs text-muted-foreground">{Math.round((r.value / Math.max(total, 1)) * 100)}%</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{empty}</p>
        )}
      </CardContent>
    </Card>
  );
}
