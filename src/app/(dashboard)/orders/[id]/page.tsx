import { getAccess } from "@/lib/access";
import { ArrowRight, ExternalLink, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { BuyerBadge } from "@/components/BuyerBadge";
import { ConfirmSubmit } from "@/components/form/ConfirmSubmit";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/config";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { colorName } from "@/lib/color-name";
import { formatDZD } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deleteOrderAction, refreshTrackingAction, setStatusAction } from "../actions";
import { statusVariant } from "../page";
import { ConfirmOrderForm } from "./ConfirmOrderForm";
import { PrintButton } from "./PrintButton";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ track?: string }> }) {
  const { id } = await params;
  const { track } = await searchParams;
  const token = await requireSession();
  const locale = (await getLocale()) as Locale;
  const [t, ts, tb, tcolors, access] = await Promise.all([getTranslations("orders"), getTranslations("status"), getTranslations("buyer"), getTranslations("colors"), getAccess()]);
  // A member limited to their own products sees only their lines (no shipping, discounts or ad) and never deletes.
  const own = access.ownProductsOnly;
  const canDelete = access.permissions.includes("delete") && !own;
  const delivery = await api.getDelivery(token).catch(() => null);
  const active = delivery?.providers.find((p) => p.id === delivery.provider);
  const autoCompany = active && active.id !== "manual" && active.configured ? active.name : null;
  const o = await api.getOrder(token, id, locale).catch((e: { status?: number }) => {
    if (e.status === 404 || e.status === 422) notFound();
    throw e;
  });
  const money = (n: number) => formatDZD(n, locale);
  const dateFmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ-u-nu-latn" : "fr-DZ", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Algiers" });
  const when = dateFmt.format(new Date(o.createdAt));
  const next = { confirmed: ["shipped"], shipped: ["delivered", "returned"], delivered: ["returned"], pending: [], cancelled: [], returned: [] }[o.status] as ("shipped" | "delivered" | "returned")[];
  const label = { shipped: t("markShipped"), delivered: t("markDelivered"), returned: t("markReturned") };
  const canCancel = o.status === "pending" || o.status === "confirmed";

  return (
    <div className="space-y-5">
      <Link href="/orders" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground print:hidden">
        <ArrowRight className="size-3.5 ltr:rotate-180" /> {t("back")}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl tracking-[0.06em]" dir="ltr">#{o.orderNumber}</h1>
          <p className="mt-1 text-xs text-muted-foreground">{when} · {o.wilaya} · {t(o.deliveryType)}</p>
          {o.autoCancelAt ? (
            <p className="mt-1.5 text-xs text-amber-400 light:text-amber-700 print:hidden">
              {t("autoCancelAt", { when: dateFmt.format(new Date(o.autoCancelAt)) })}{" "}
              <Link href="/settings/orders" className="underline underline-offset-2">{t("autoCancelChange")}</Link>
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PrintButton label={t("print")} />
        </div>
      </div>

      {/* Three separate statuses: the order itself, the parcel, the payment. */}
      <ul className="grid grid-cols-3 gap-2 print:hidden">
        <li className="rounded-2xl border border-border/60 bg-card p-3">
          <p className="text-[11px] text-muted-foreground">{t("statusOrder")}</p>
          <Badge className="mt-1.5" variant={statusVariant[o.status]}>{ts(o.status)}</Badge>
        </li>
        <li className="rounded-2xl border border-border/60 bg-card p-3">
          <p className="text-[11px] text-muted-foreground">{t("statusShipping")}</p>
          <Badge className="mt-1.5" variant="secondary"><span dir="ltr">{o.deliveryStatus ?? "—"}</span></Badge>
        </li>
        <li className="rounded-2xl border border-border/60 bg-card p-3">
          <p className="text-[11px] text-muted-foreground">{t("statusPayment")}</p>
          <Badge className="mt-1.5" variant={o.paymentStatus === "paid" ? "success" : o.paymentStatus === "failed" ? "danger" : "warning"}>{t(o.paymentStatus)}</Badge>
        </li>
      </ul>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>{t("products")}</CardTitle></CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {o.items.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                    <div className="min-w-0">
                      <p className="label truncate">{i.name}</p>
                      <p className="text-xs text-muted-foreground">{i.size}{i.color ? ` · ${colorName(tcolors, i.color)}` : ""} × {i.quantity} · {money(i.unitPrice)}</p>
                    </div>
                    <p className="text-sm font-semibold">{money(i.lineTotal)}</p>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-2 border-t border-border pt-4 text-sm">
                <Line k={t("subtotal")} v={money(o.subtotal)} />
                {own ? null : <Line k={t("shipping")} v={o.shippingFee === 0 ? t("free") : money(o.shippingFee)} />}
                {o.looks.map((b, i) => (
                  <Line key={i} k={`${t("lookDiscount")}${b.name ? ` «${b.name}»` : ""} (${b.percent}%)${b.sets > 1 ? ` ×${b.sets}` : ""}`} v={`-${money(b.amount)}`} />
                ))}
                {o.discountTotal - o.lookDiscount > 0 ? <Line k={`${t("discount")}${o.discountCode ? ` (${o.discountCode})` : ""}`} v={`-${money(o.discountTotal - o.lookDiscount)}`} /> : null}
                <div className="flex items-center justify-between border-t border-border pt-3 text-base font-semibold"><dt>{t("total")}</dt><dd>{money(o.total)}</dd></div>
                <Line k={t("payment")} v={`${t(o.paymentMethod)} · ${t(o.paymentStatus)}`} />
                {own ? <p className="text-[11px] text-muted-foreground">{t("ownOnlyNotice")}</p> : <Line k={t("adFrom")} v={o.ad ? [o.ad.source, o.ad.campaign, o.ad.content].filter(Boolean).join(" · ") || o.ad.medium : t("noAd")} />}
                {o.adEvents && (o.adEvents.meta || o.adEvents.tiktok) ? (
                  <Line
                    k={t("adEvents")}
                    v={
                      <span className="inline-flex flex-wrap justify-end gap-1.5 print:hidden">
                        {(["meta", "tiktok"] as const).map((p) => {
                          const e = o.adEvents?.[p];
                          if (!e) return null;
                          return (
                            <span key={p} title={e.error ?? undefined} className={e.status === "sent" ? "rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400 light:text-emerald-700" : "rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-semibold text-destructive"}>
                              {p === "meta" ? "Meta" : "TikTok"} · {t(e.status === "sent" ? "adEventSent" : "adEventFailed")}
                            </span>
                          );
                        })}
                      </span>
                    }
                  />
                ) : null}
              </dl>
            </CardContent>
          </Card>

          {o.trackingNumber ? (
            <Card>
              <CardContent className="space-y-1 text-sm">
                <p><span className="text-muted-foreground">{t("company")}:</span> {o.deliveryCompany}</p>
                <p><span className="text-muted-foreground">{t("tracking")}:</span> <strong dir="ltr">{o.trackingNumber}</strong></p>
                {o.carrierTrackingUrl ? (
                  <p className="print:hidden"><a href={o.carrierTrackingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold underline"><ExternalLink className="size-3.5" /> {t("openAtCarrier")}</a></p>
                ) : null}
                {o.deliveryStatus ? <p><span className="text-muted-foreground">{t("deliveryStatus")}:</span> {o.deliveryStatus === "not_found" ? <span className="text-destructive">{t("parcelNotFound")}</span> : <span dir="ltr">{o.deliveryStatus}</span>}</p> : null}
                {track === "gone" ? <p role="alert" className="text-xs text-destructive">{t("trackGone", { company: o.deliveryCompany ?? "" })}</p> : null}
                {track === "failed" ? <p role="alert" className="text-xs text-destructive">{t("trackFailed")}</p> : null}
                {o.deliveryCompany && o.deliveryCompany !== "manual" && ["confirmed", "shipped"].includes(o.status) ? (
                  <form action={refreshTrackingAction.bind(null, o.id)} className="pt-1 print:hidden">
                    <button type="submit" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>{t("refreshTracking")}</button>
                  </form>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>{t("customer")}</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {o.customer ? (
                <>
                  <dl className="space-y-1.5">
                    <Line k={t("name")} v={o.customer.name} />
                    <Line k={t("phone")} v={<span dir="ltr">{o.customer.phone}</span>} />
                    <Line k={t("commune")} v={`${o.customer.commune}${o.customer.daira ? ` (${o.customer.daira})` : ""}`} />
                    <Line k={t("address")} v={o.customer.address} />
                  </dl>
                  <div className="flex flex-wrap gap-2 print:hidden">
                    <a href={o.customer.telUrl} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}><Phone /> {t("call")}</a>
                    <a href={o.customer.whatsappAskUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "sm" }), "bg-[#128c4a] text-white hover:bg-[#128c4a]/90")}><MessageCircle /> {t("whatsappAsk")}</a>
                  </div>
                  <p className="text-xs text-muted-foreground">{t("pendingHint")}</p>
                </>
              ) : (
                <p className="text-xs leading-relaxed text-muted-foreground">{t("customerHidden")}</p>
              )}
            </CardContent>
          </Card>

          {o.buyer ? (
            <Card className="print:hidden">
              <CardHeader><CardTitle>{tb("title")}</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground">{tb("code")} <span className="font-mono" dir="ltr">{o.buyer.code}</span></span>
                  <BuyerBadge risk={o.buyer.risk} />
                </div>
                {o.buyer.previousOrders === 0 ? (
                  <p className="text-xs text-muted-foreground">{tb("firstOrder")}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">{tb("history", { orders: o.buyer.previousOrders, delivered: o.buyer.delivered, returned: o.buyer.returned, cancelled: o.buyer.cancelled })}</p>
                )}
                {o.buyer.risk ? <p className={cn("rounded-xl px-3 py-2 text-xs", o.buyer.risk === "loyal" ? "bg-emerald-400/10 text-emerald-300 light:bg-emerald-50 light:text-emerald-800" : o.buyer.risk === "watch" ? "bg-amber-400/10 text-amber-200 light:bg-amber-50 light:text-amber-900" : "bg-red-400/10 text-red-300 light:bg-red-50 light:text-red-800")}>{tb(`advice.${o.buyer.risk}`)}</p> : null}
                {o.buyer.sameConnectionOthers > 0 ? <p className="text-xs text-muted-foreground">{tb("sameConnection", { n: o.buyer.sameConnectionOthers })}</p> : null}
                <p className="text-[11px] text-muted-foreground">{tb("privacy")}</p>
              </CardContent>
            </Card>
          ) : null}

          {o.status === "pending" ? (
            <Card className="print:hidden">
              <CardHeader><CardTitle>{t("confirm")}</CardTitle></CardHeader>
              <CardContent><ConfirmOrderForm id={o.id} autoCompany={autoCompany} companies={delivery?.customCompanies.map((c) => c.name) ?? []} /></CardContent>
            </Card>
          ) : null}

          {next.length > 0 || canCancel ? (
            <Card className="print:hidden">
              <CardHeader><CardTitle>{t("actions")}</CardTitle></CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {next.map((s) => (
                  <form key={s} action={setStatusAction.bind(null, o.id, s)}>
                    <button type="submit" className={cn(buttonVariants({ size: "sm", variant: s === "returned" ? "outline" : "default" }))}>{label[s]}</button>
                  </form>
                ))}
                {canCancel ? (
                  <form action={setStatusAction.bind(null, o.id, "cancelled")}>
                    <ConfirmSubmit message={t("confirmCancel")} className={cn(buttonVariants({ size: "sm", variant: "outline" }), "text-destructive")}>{t("cancel")}</ConfirmSubmit>
                  </form>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {/* Delete for good: the owner's choice (or whoever has the delete permission), for any status. */}
          {canDelete ? <Card className="border-destructive/30 print:hidden">
            <CardHeader><CardTitle>{t("deleteTitle")}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">{t(canCancel ? "deleteHintStock" : "deleteHintNoStock")}{o.trackingNumber ? ` ${t("deleteHintParcel")}` : ""}</p>
              <form action={deleteOrderAction.bind(null, o.id)}>
                <ConfirmSubmit message={t("confirmDelete", { number: o.orderNumber })} className={cn(buttonVariants({ size: "sm", variant: "outline" }), "border-destructive/50 text-destructive")}>{t("delete")}</ConfirmSubmit>
              </form>
            </CardContent>
          </Card> : null}
        </div>
      </div>
    </div>
  );
}

function Line({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="text-end">{v}</dd>
    </div>
  );
}
