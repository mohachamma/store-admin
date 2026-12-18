import { Eye, EyeOff, Package, Pencil, Plus, Search, Tags, Warehouse } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Locale } from "@/i18n/config";
import { api } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { requireSession } from "@/lib/auth";
import { colorName } from "@/lib/color-name";
import { formatDZD } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AudienceSelect } from "./AudienceSelect";
import { ProductQuickView } from "./ProductQuickView";
import { publishProductAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("products"))("title") };
}

const PAGE = 20;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string; view?: string; owner?: string }> }) {
  const sp = await searchParams;
  const status = sp.status === "published" || sp.status === "draft" ? sp.status : undefined;
  const q = sp.q?.trim() || undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const owner = sp.owner?.trim() || undefined;
  const token = await requireSession();
  const locale = (await getLocale()) as Locale;
  const access = await getAccess();
  const [t, tcolors, tl, list, owners] = await Promise.all([
    getTranslations("products"),
    getTranslations("colors"),
    getTranslations("labels"),
    api.listProducts(token, { q, status, ownerId: access.ownProductsOnly ? undefined : owner, limit: PAGE, offset: (page - 1) * PAGE }, locale),
    access.ownProductsOnly ? [] : api.listProductOwners(token).catch(() => []),
  ]);
  const ownerEmail = (id: string | null) => (id ? (owners.find((o) => o.id === id)?.email ?? null) : null);
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, status, owner, ...over })) if (v) p.set(k, v);
    const s = p.toString();
    return `/products${s ? `?${s}` : ""}`;
  };
  const pages = Math.max(1, Math.ceil(list.total / PAGE));
  const pageParam = page > 1 ? String(page) : undefined;
  const viewed = list.items.find((p) => p.id === sp.view);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/products/inventory" className={cn(buttonVariants({ variant: "outline" }))}><Warehouse /> {t("inventory")}</Link>
          <Link href="/products/new" className={cn(buttonVariants())}><Plus /> {t("add")}</Link>
        </div>
      </div>

      {access.ownProductsOnly ? <p className="rounded-2xl border border-border bg-secondary/40 px-4 py-2.5 text-xs text-muted-foreground">{t("ownOnlyNotice")}</p> : null}

      <form action="/products" className="flex gap-2">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        {owner ? <input type="hidden" name="owner" value={owner} /> : null}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder={t("search")} className="ps-11" dir="auto" />
        </div>
        <Button type="submit" variant="outline">{t("search").split(" ")[0]}</Button>
      </form>

      <nav className="flex gap-2" aria-label={t("title")}>
        {([undefined, "published", "draft"] as const).map((s) => (
          <Link key={s ?? "all"} href={href({ status: s, page: undefined })} className={cn("rounded-full border px-4 py-2 text-xs font-semibold transition", s === status ? "border-ink bg-ink text-paper" : "border-border hover:border-foreground")}>
            {s ? t(s) : t("all")}
          </Link>
        ))}
      </nav>
      {owners.length ? (
        <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label={t("ownerFilter")}>
          {[{ id: undefined, label: t("ownerAll") }, ...owners.map((o) => ({ id: o.id, label: o.email })), { id: "none", label: t("ownerUnassigned") }].map((o) => (
            <Link key={o.id ?? "all"} href={href({ owner: o.id, page: undefined })} dir={o.id && o.id !== "none" ? "ltr" : undefined} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition", o.id === owner ? "border-ink bg-ink text-paper" : "border-border text-muted-foreground hover:border-foreground")}>
              {o.label}
            </Link>
          ))}
        </nav>
      ) : null}
      <p className="text-xs text-muted-foreground">{t("count", { count: list.total })}</p>

      {list.items.length === 0 ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-border py-16 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="grid gap-2 lg:grid-cols-2">
          {list.items.map((p) => (
            <li key={p.id}>
              <Link
                href={href({ page: pageParam, view: p.id })}
                scroll={false}
                className="flex items-center gap-3 rounded-[var(--radius-card)] border border-border p-2.5 transition hover:border-foreground/30"
              >
                <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary p-1">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails of uploaded photos
                    <img src={p.image} alt="" className="size-full object-contain" />
                  ) : (
                    <Package className="size-5 text-muted-foreground" strokeWidth={1.5} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="label min-w-0 flex-1 truncate" dir="auto">{p.name}</span>
                    <span className={cn("size-2 shrink-0 rounded-full", p.isPublished ? "bg-emerald-500" : "bg-muted-foreground/40")} title={p.isPublished ? t("published") : t("draft")} />
                  </span>
                  <span className="mt-0.5 flex items-baseline justify-between gap-2 text-xs">
                    <span className="truncate text-muted-foreground">{p.categoryName}</span>
                    <span className="shrink-0 font-semibold">{p.price === null ? t("noVariants") : formatDZD(p.price, locale)}</span>
                  </span>
                  <span className={cn("mt-0.5 block truncate text-[11px]", p.soldOut.length ? "text-destructive" : "text-muted-foreground")}>
                    {t("stock", { n: p.totalStock })}
                    {p.soldOut.length ? ` · ${t("soldOutSizes")} ${p.soldOut.length}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}


      {viewed ? (
        <ProductQuickView
          key={viewed.id}
          name={viewed.name}
          image={viewed.image}
          subtitle={viewed.categoryName}
          closeHref={href({ page: pageParam })}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-semibold">{viewed.price === null ? t("noVariants") : formatDZD(viewed.price, locale)}</span>
              {viewed.compareAtPrice ? <s className="text-sm text-muted-foreground">{formatDZD(viewed.compareAtPrice, locale)}</s> : null}
              <Badge variant={viewed.isPublished ? "success" : "secondary"} className="ms-auto">{viewed.isPublished ? t("published") : t("draft")}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{t("variants", { n: viewed.variantCount })} · {t("stock", { n: viewed.totalStock })}</p>
            {owners.length ? (
              <p className="flex items-center justify-between gap-3 text-sm">
                <span>{t("owner")}</span>
                <span className="truncate text-xs font-semibold" dir="ltr">{ownerEmail(viewed.ownerId) ?? t("ownerNone")}</span>
              </p>
            ) : null}
            {viewed.soldOut.length ? (
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-destructive">
                <span className="font-semibold">{t("soldOutSizes")}</span>
                {Object.entries(Object.groupBy(viewed.soldOut, (x) => x.color)).map(([color, items]) => (
                  <span key={color} className="rounded-full bg-destructive/10 px-2 py-0.5" dir="auto">
                    {color ? `${colorName(tcolors, color)}: ` : ""}{items!.map((i) => i.size).join("، ")}
                  </span>
                ))}
              </p>
            ) : null}
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>{t("audience")}</span>
              <AudienceSelect id={viewed.id} value={viewed.audience} />
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <Link href={`/products/${viewed.id}`} className={cn(buttonVariants(), "w-full")}><Pencil /> {t("edit")}</Link>
              <form action={publishProductAction.bind(null, viewed.id, !viewed.isPublished)}>
                <Button type="submit" variant="outline" className="w-full">
                  {viewed.isPublished ? <EyeOff /> : <Eye />}
                  {viewed.isPublished ? t("hide") : t("publish")}
                </Button>
              </form>
              <Link href={`/products/labels?product=${viewed.id}`} className={cn(buttonVariants({ variant: "outline" }), "w-full sm:col-span-2")}><Tags /> {tl("fromProduct")}</Link>
            </div>
          </div>
        </ProductQuickView>
      ) : null}

      {pages > 1 ? (
        <div className="flex items-center justify-between pt-2 text-xs">
          {page > 1 ? <Link href={href({ page: String(page - 1) })} className="rounded-full border border-border px-4 py-2 font-semibold">{t("prev")}</Link> : <span />}
          <span className="text-muted-foreground">{page} / {pages}</span>
          {page < pages ? <Link href={href({ page: String(page + 1) })} className="rounded-full border border-border px-4 py-2 font-semibold">{t("next")}</Link> : <span />}
        </div>
      ) : null}
    </div>
  );
}
