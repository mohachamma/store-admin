import { BellRing, Check, MessageCircle, PackageCheck, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ConfirmSubmit } from "@/components/form/ConfirmSubmit";
import { Card, CardContent } from "@/components/ui/card";
import type { Locale } from "@/i18n/config";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { colorName } from "@/lib/color-name";
import { deleteAlertsAction, markNotifiedAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("stockAlerts"))("title") };
}

export default async function StockAlertsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const token = await requireSession();
  const locale = (await getLocale()) as Locale;
  const [t, tcolors, data] = await Promise.all([getTranslations("stockAlerts"), getTranslations("colors"), api.listStockAlerts(token, locale)]);
  const ready = data.groups.filter((g) => g.ready);
  const waiting = data.groups.filter((g) => !g.ready);
  const sp = await searchParams;
  const tab = sp.tab === "waiting" || sp.tab === "ready" ? sp.tab : ready.length ? "ready" : "waiting";
  const shown = tab === "ready" ? ready : waiting;
  const dateFmt = new Intl.DateTimeFormat(locale === "fr" ? "fr-DZ" : "ar-DZ", { day: "numeric", month: "short", timeZone: "Africa/Algiers" });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label={t("statWaiting")} value={data.totals.waiting} />
        <Stat label={t("statReady")} value={data.totals.ready} accent={data.totals.ready > 0} />
        <Stat label={t("statNotified")} value={data.totals.notified30d} />
      </div>

      <nav className="flex gap-2" aria-label={t("title")}>
        {(["ready", "waiting"] as const).map((k) => (
          <Link
            key={k}
            href={`/stock-alerts?tab=${k}`}
            aria-current={tab === k ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm transition ${tab === k ? "bg-ink text-paper" : "border border-border text-muted-foreground hover:text-foreground"}`}
          >
            {t(k === "ready" ? "tabReady" : "tabWaiting")} · {(k === "ready" ? ready : waiting).length}
          </Link>
        ))}
      </nav>

      <p className="text-xs text-muted-foreground">{t(tab === "ready" ? "readyHint" : "waitingHint")}</p>

      {shown.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            {tab === "ready" ? <PackageCheck className="size-8 text-muted-foreground" /> : <BellRing className="size-8 text-muted-foreground" />}
            <p className="text-sm text-muted-foreground">{t(tab === "ready" ? "emptyReady" : "emptyWaiting")}</p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {shown.map((g) => {
            const ids = g.requests.map((r) => r.id);
            return (
              <li key={g.variantId}>
                <Card>
                  <CardContent className="space-y-3 pt-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary p-1">
                        {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails */}
                        {g.image ? <img src={g.image} alt="" className="size-full object-contain" /> : null}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link href={`/products/${g.productId}`} className="label block truncate hover:underline">{g.productName}</Link>
                        <p className="text-xs text-muted-foreground">{[g.color ? colorName(tcolors, g.color) : null, g.size ? t("size", { size: g.size }) : null].filter(Boolean).join(" · ")}</p>
                        <p className={`mt-0.5 text-xs font-medium ${g.ready ? "text-emerald-400 light:text-emerald-700" : "text-amber-500"}`}>
                          {g.ready ? t("inStock", { count: g.stock }) : t("soldOut")}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{t("people", { count: g.waiting })}</span>
                    </div>

                    <ul className="divide-y divide-border rounded-2xl border border-border/60">
                      {g.requests.map((r) => (
                        <li key={r.id} className="flex items-center gap-2 px-3 py-2">
                          <span className="min-w-0 flex-1 overflow-hidden">
                            <span className="block whitespace-nowrap text-sm tabular-nums" dir="ltr">{r.phone}</span>
                            <span className="block truncate text-[11px] text-muted-foreground">{t("askedOn", { date: dateFmt.format(new Date(r.createdAt)) })}</span>
                          </span>
                          {g.ready ? (
                            <>
                              <a
                                href={r.whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t("whatsapp")}
                                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500"
                              >
                                <MessageCircle className="size-3.5" /> <span className="max-[400px]:sr-only">{t("whatsapp")}</span>
                              </a>
                              <form action={markNotifiedAction.bind(null, [r.id])}>
                                <button type="submit" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs transition hover:bg-secondary">
                                  <Check className="size-3.5" /> {t("sent")}
                                </button>
                              </form>
                            </>
                          ) : null}
                          <form action={deleteAlertsAction.bind(null, [r.id])}>
                            <ConfirmSubmit message={t("confirmDelete")} aria-label={t("delete")} className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-red-400">
                              <Trash2 className="size-4" />
                            </ConfirmSubmit>
                          </form>
                        </li>
                      ))}
                    </ul>

                    {g.ready && ids.length > 1 ? (
                      <form action={markNotifiedAction.bind(null, ids)} className="flex justify-end">
                        <ConfirmSubmit message={t("confirmAllSent", { count: ids.length })} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                          <Check className="size-3.5" /> {t("allSent")}
                        </ConfirmSubmit>
                      </form>
                    ) : null}
                    {!g.ready ? (
                      <Link href={`/products/${g.productId}`} className="inline-block text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                        {t("restock")}
                      </Link>
                    ) : null}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-[11px] text-muted-foreground">{t("privacy")}</p>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`rounded-2xl px-3 py-2.5 ${accent ? "bg-ink text-paper" : "bg-secondary/70"}`}>
      <p className={`text-[11px] ${accent ? "opacity-80" : "text-muted-foreground"}`}>{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
