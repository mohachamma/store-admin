import { AlertTriangle, ChevronLeft, Search, StickyNote, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Input } from "@/components/ui/input";
import type { Locale } from "@/i18n/config";
import { BuyerBadge } from "@/components/BuyerBadge";
import { api, type CustomerFilters } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { formatDZD } from "@/lib/format";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("customers") };
}

const SORTS = ["spent", "recent", "orders", "new"] as const;
const PAGE = 30;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string; page?: string; tab?: string }> }) {
  const token = await requireSession();
  const locale = (await getLocale()) as Locale;
  const sp = await searchParams;
  const sort = (SORTS as readonly string[]).includes(sp.sort ?? "") ? (sp.sort as CustomerFilters["sort"]) : "spent";
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const tab = sp.tab === "repeat" || sp.tab === "returners" ? sp.tab : "accounts";
  const [t, data, buyers] = await Promise.all([
    getTranslations("customers"),
    api.listCustomers(token, { q: q || undefined, sort, limit: tab === "accounts" ? PAGE : 1, offset: tab === "accounts" ? (page - 1) * PAGE : 0 }),
    tab === "accounts" ? Promise.resolve(null) : api.listBuyers(token, tab),
  ]);
  const money = (n: number) => formatDZD(n, locale);
  const when = (iso: string | null) => (iso ? new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ-u-nu-latn" : "fr-DZ", { dateStyle: "medium" }).format(new Date(iso)) : "—");
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const m = { q: q || undefined, sort, page: undefined as string | undefined, ...over };
    for (const [k, v] of Object.entries(m)) if (v) p.set(k, v);
    return `/customers?${p}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label={t("registered")} value={String(data.total)} />
        <Stat label={t("guestOrders")} value={String(data.guests.orders)} hint={t("guestSales", { n: money(data.guests.sales) })} />
      </div>
      <p className="rounded-2xl bg-secondary px-4 py-3 text-xs leading-relaxed text-muted-foreground">{t("privacy")}</p>

      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {(["accounts", "repeat", "returners"] as const).map((k) => (
          <Link key={k} href={k === "accounts" ? "/customers" : `/customers?tab=${k}`} className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition", k === tab ? "border-ink bg-ink text-paper" : "border-border hover:border-foreground")}>
            {t(`tab.${k}`)}
          </Link>
        ))}
      </div>

      {buyers ? (
        <BuyersTab buyers={buyers} tab={tab as "repeat" | "returners"} money={money} when={when} />
      ) : (
      <>
      <form className="relative" action="/customers">
        <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input name="q" defaultValue={q} placeholder={t("search")} className="ps-11" dir="auto" />
        <input type="hidden" name="sort" value={sort} />
      </form>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {SORTS.map((s) => (
          <Link key={s} href={href({ sort: s })} className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition", s === sort ? "border-ink bg-ink text-paper" : "border-border hover:border-foreground")}>
            {t(`sort.${s}`)}
          </Link>
        ))}
      </div>

      {data.items.length === 0 ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-border py-16 text-center text-sm text-muted-foreground">{q ? t("noResults") : t("empty")}</p>
      ) : (
        <ul className="divide-y divide-border rounded-[var(--radius-card)] border border-border">
          {data.items.map((c) => (
            <li key={c.id}>
              <Link href={`/customers/${c.id}`} className="flex items-center gap-3 p-4 transition hover:bg-secondary/50">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary"><UserRound className="size-5 text-muted-foreground" strokeWidth={1.6} /></span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                    <span className="truncate" dir="auto">{c.name || c.email || t("noName")}</span>
                    {c.hasNote ? <StickyNote className="size-3.5 shrink-0 text-gold" aria-label={t("hasNote")} /> : null}
                    {c.returned >= 2 ? <AlertTriangle className="size-3.5 shrink-0 text-amber-400" aria-label={t("manyReturns")} /> : null}
                  </p>
                  <p className="truncate text-xs text-muted-foreground" dir="ltr">{[c.email, c.phone].filter(Boolean).join(" · ") || "—"}</p>
                  <p className="text-xs text-muted-foreground">{t("line", { orders: c.orders, delivered: c.delivered, returned: c.returned })} · {t("last")}: {when(c.lastOrderAt)}</p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums" dir="ltr">{money(c.spent)}</p>
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground ltr:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data.total > PAGE ? (
        <div className="flex items-center justify-between text-xs">
          {page > 1 ? <Link href={href({ page: String(page - 1) })} className="rounded-full border border-border px-4 py-2 font-semibold">{t("prev")}</Link> : <span />}
          <span className="text-muted-foreground">{page} / {Math.ceil(data.total / PAGE)}</span>
          {page * PAGE < data.total ? <Link href={href({ page: String(page + 1) })} className="rounded-full border border-border px-4 py-2 font-semibold">{t("next")}</Link> : <span />}
        </div>
      ) : null}
      </>
      )}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-card px-5 py-4 shadow-[var(--shadow-card)] backdrop-blur-xl light:border light:border-border">
      <p className="label text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-3xl tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

async function BuyersTab({ buyers, tab, money, when }: { buyers: Awaited<ReturnType<typeof api.listBuyers>>; tab: "repeat" | "returners"; money: (n: number) => string; when: (iso: string | null) => string }) {
  const t = await getTranslations("customers");
  const ts = await getTranslations("status");
  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-secondary px-4 py-3 text-xs leading-relaxed text-muted-foreground">{t(`buyers.${tab}Hint`)}</p>
      <p className="text-xs text-muted-foreground">{t("buyers.counts", { repeat: buyers.counts.repeat, returners: buyers.counts.returners })}</p>
      {buyers.items.length === 0 ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-border py-16 text-center text-sm text-muted-foreground">{t("buyers.empty")}</p>
      ) : (
        <ul className="divide-y divide-border rounded-[var(--radius-card)] border border-border">
          {buyers.items.map((b) => (
            <li key={b.code} className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm font-semibold"><span className="font-mono" dir="ltr">{b.code}</span> <BuyerBadge risk={b.risk} /></p>
                <p className="text-sm font-semibold tabular-nums" dir="ltr">{money(b.spent)}</p>
              </div>
              <p className="text-xs text-muted-foreground">{t("line", { orders: b.orders, delivered: b.delivered, returned: b.returned })}{b.cancelled ? ` · ${t("buyers.cancelled", { n: b.cancelled })}` : ""} · {t("last")}: {when(b.lastOrderAt)}</p>
              <div className="flex flex-wrap gap-1.5">
                {b.recentOrders.map((o) => (
                  <Link key={o.id} href={`/orders/${o.id}`} className="rounded-full border border-border px-3 py-1 text-[11px] hover:border-foreground" dir="ltr">
                    #{o.orderNumber} · {ts(o.status)}
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11px] text-muted-foreground">{t("buyers.privacy")}</p>
    </div>
  );
}
