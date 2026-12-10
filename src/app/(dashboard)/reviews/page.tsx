import { Check, EyeOff, Star, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ConfirmSubmit } from "@/components/form/ConfirmSubmit";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible } from "@/components/ui/collapsible";
import type { Locale } from "@/i18n/config";
import { api } from "@/lib/api";
import type { ReviewStatus } from "@/lib/api/types";
import { requireSession } from "@/lib/auth";
import { colorName } from "@/lib/color-name";
import { deleteReviewAction, setReviewStatusAction } from "./actions";
import { ReplyForm, ReviewSettingsForm } from "./ReviewForms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("reviews"))("title") };
}

const PAGE = 30;
const TABS: ReviewStatus[] = ["pending", "published", "hidden"];

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const token = await requireSession();
  const locale = (await getLocale()) as Locale;
  const sp = await searchParams;
  const page = Math.max(0, Math.min(200, Number(sp.page) || 0));
  const asked = TABS.find((s) => s === sp.status);
  // Open on "to approve" when something waits, else on the published ones.
  const first = asked ? null : await api.listReviews(token, { status: "pending", limit: PAGE }, locale);
  const status: ReviewStatus = asked ?? (first && first.counts.pending > 0 ? "pending" : "published");
  const [t, tcolors, data, settings] = await Promise.all([
    getTranslations("reviews"),
    getTranslations("colors"),
    first && status === "pending" ? first : api.listReviews(token, { status, limit: PAGE, offset: page * PAGE }, locale),
    api.getReviewSettings(token),
  ]);
  const dateFmt = new Intl.DateTimeFormat(locale === "fr" ? "fr-DZ" : "ar-DZ", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Algiers" });
  const href = (s: ReviewStatus, p = 0) => `/reviews?status=${s}${p ? `&page=${p}` : ""}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Collapsible
        title={t("settings.title")}
        hint={settings.enabled ? (settings.autoPublish ? t("settings.stateAuto") : t("settings.stateManual")) : t("settings.stateOff")}
      >
        <ReviewSettingsForm value={settings} />
      </Collapsible>

      <nav className="flex flex-wrap gap-2" aria-label={t("title")}>
        {TABS.map((s) => (
          <Link
            key={s}
            href={href(s)}
            aria-current={status === s ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm transition ${status === s ? "bg-ink text-paper" : "border border-border text-muted-foreground hover:text-foreground"}`}
          >
            {t(`tabs.${s}`)} · {data.counts[s]}
          </Link>
        ))}
      </nav>

      {data.items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <Star className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t(`empty.${status}`)}</p>
            {status === "pending" ? <p className="max-w-md text-xs text-muted-foreground">{t("howItWorks")}</p> : null}
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {data.items.map((r) => (
            <li key={r.id}>
              <Card>
                <CardContent className="space-y-3 pt-4">
                  <div className="flex items-start gap-3">
                    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails */}
                      {r.image ? <img src={r.image} alt="" className="size-full object-contain" /> : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/products/${r.productId}`} className="label block truncate hover:underline">{r.productName}</Link>
                      <p className="text-xs text-muted-foreground">
                        {[r.size ? t("size", { size: r.size }) : null, r.color ? colorName(tcolors, r.color) : null, r.orderNumber ? `#${r.orderNumber}` : null].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <Stars value={r.rating} label={t("stars", { count: r.rating })} />
                  </div>

                  <div className="rounded-2xl bg-secondary/60 p-3">
                    <p className="text-sm font-medium">
                      {r.name} <span className="text-xs font-normal text-muted-foreground">· {dateFmt.format(new Date(r.createdAt))} · {t("verified")}</span>
                    </p>
                    {r.body ? <p className="mt-1 whitespace-pre-line text-sm leading-relaxed" dir="auto">{r.body}</p> : <p className="mt-1 text-xs text-muted-foreground">{t("noText")}</p>}
                    {r.photos.length ? (
                      <div className="mt-2 flex gap-2">
                        {r.photos.map((p) => (
                          <a key={p} href={p} target="_blank" rel="noopener noreferrer" className="block size-20 overflow-hidden rounded-xl bg-secondary">
                            {/* eslint-disable-next-line @next/next/no-img-element -- customer photos */}
                            <img src={p} alt={t("photo")} className="size-full object-cover" />
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {r.reply ? (
                    <div className="ms-4 border-s-2 border-ink/60 ps-3">
                      <p className="text-[11px] font-semibold text-muted-foreground">{t("yourReply")}</p>
                      <p className="whitespace-pre-line text-sm" dir="auto">{r.reply.text}</p>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    {r.status !== "published" ? (
                      <form action={setReviewStatusAction.bind(null, r.id, "published")}>
                        <button type="submit" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-paper transition hover:opacity-90">
                          <Check className="size-3.5" /> {t("publish")}
                        </button>
                      </form>
                    ) : null}
                    {r.status !== "hidden" ? (
                      <form action={setReviewStatusAction.bind(null, r.id, "hidden")}>
                        <button type="submit" className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-1.5 text-xs transition hover:bg-secondary">
                          <EyeOff className="size-3.5" /> {t("hide")}
                        </button>
                      </form>
                    ) : null}
                    <form action={deleteReviewAction.bind(null, r.id)} className="ms-auto">
                      <ConfirmSubmit message={t("confirmDelete")} aria-label={t("delete")} className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-red-400">
                        <Trash2 className="size-4" />
                      </ConfirmSubmit>
                    </form>
                  </div>
                  <ReplyForm id={r.id} reply={r.reply?.text ?? null} />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {data.total > PAGE ? (
        <div className="flex justify-between text-xs">
          {page > 0 ? <Link href={href(status, page - 1)} className="rounded-full border border-border px-4 py-1.5">{t("prev")}</Link> : <span />}
          {(page + 1) * PAGE < data.total ? <Link href={href(status, page + 1)} className="rounded-full border border-border px-4 py-1.5">{t("next")}</Link> : null}
        </div>
      ) : null}
    </div>
  );
}

function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span className="flex shrink-0 items-center gap-0.5" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`size-3.5 ${i <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} />
      ))}
    </span>
  );
}
