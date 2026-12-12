import { AlertTriangle, ArrowRight, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/config";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { formatDZD } from "@/lib/format";
import { cn } from "@/lib/utils";
import { statusVariant } from "../../orders/page";
import { getAccess } from "@/lib/access";
import { DeleteCustomer } from "./DeleteCustomer";
import { NoteForm } from "./NoteForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("customers") };
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const token = await requireSession();
  const locale = (await getLocale()) as Locale;
  const { id } = await params;
  const [t, ts, access, c] = await Promise.all([
    getTranslations("customers"),
    getTranslations("status"),
    getAccess(),
    api.getCustomer(token, id).catch((e: { status?: number }) => {
      if (e.status === 404 || e.status === 422) notFound();
      throw e;
    }),
  ]);
  const money = (n: number) => formatDZD(n, locale);
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ-u-nu-latn" : "fr-DZ", { dateStyle: "medium" });
  const returnRate = c.delivered + c.returned > 0 ? Math.round((c.returned / (c.delivered + c.returned)) * 100) : 0;

  return (
    <div className="space-y-5">
      <Link href="/customers" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowRight className="size-3.5 ltr:rotate-180" /> {t("back")}
      </Link>
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-medium" dir="auto">{c.name || c.email || t("noName")}</h1>
        <p className="text-xs text-muted-foreground">{t("since", { date: fmt.format(new Date(c.createdAt)) })}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{t("contact")}</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <dl className="space-y-1.5">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{t("email")}</dt><dd dir="ltr">{c.email ?? "—"}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{t("phone")}</dt><dd dir="ltr">{c.phone ?? "—"}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{t("favorites")}</dt><dd>{c.favorites}</dd></div>
            </dl>
            {c.phone ? (
              <div className="flex flex-wrap gap-2">
                <a href={`tel:${c.phone}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}><Phone /> {t("call")}</a>
                {c.whatsappUrl ? <a href={c.whatsappUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "sm" }), "bg-[#128c4a] text-white hover:bg-[#128c4a]/90")}><MessageCircle /> {t("whatsapp")}</a> : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t("spending")}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="font-display text-3xl tabular-nums" dir="ltr">{money(c.spent)}</p>
            <p className="text-xs text-muted-foreground">{t("line", { orders: c.orders, delivered: c.delivered, returned: c.returned })}</p>
            {c.returned >= 2 || returnRate >= 40 ? (
              <p className="flex items-start gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-200 light:bg-amber-50 light:text-amber-900"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> {t("returnWarning", { n: c.returned, pct: returnRate })}</p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>{t("note")}</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs text-muted-foreground">{t("noteHint")}</p>
          <NoteForm id={c.id} note={c.note} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t("orders")}</CardTitle></CardHeader>
        <CardContent>
          {c.orderList.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">{t("noOrders")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {c.orderList.map((o) => (
                <li key={o.id}>
                  <Link href={`/orders/${o.id}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold" dir="ltr">#{o.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{fmt.format(new Date(o.createdAt))} · {t("items", { n: o.itemCount })}</p>
                    </div>
                    <Badge variant={statusVariant[o.status]}>{ts(o.status)}</Badge>
                    <p className="w-24 text-end text-sm font-semibold tabular-nums" dir="ltr">{money(o.total)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Delete for good (needs the delete permission): account, profile, favorites and note; orders stay as guest orders. */}
      {access.permissions.includes("delete") ? (
        <Card className="border-destructive/30">
          <CardHeader><CardTitle>{t("deleteTitle")}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">{t("deleteHint")}</p>
            <DeleteCustomer id={c.id} label={t("delete")} confirm={t("confirmDelete", { name: c.name || c.email || "" })} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
