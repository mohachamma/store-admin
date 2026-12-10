import { ArrowDown, ArrowUp, Pencil, Plus, Ruler } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { DeleteButton } from "@/components/form/DeleteButton";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { deleteSizeGuideAction, moveSizeGuideAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("sizeGuides"))("title") };
}

export default async function SizeGuidesPage() {
  const token = await requireSession();
  const [t, guides] = await Promise.all([getTranslations("sizeGuides"), api.listSizeGuides(token)]);
  const round = "grid size-9 place-items-center rounded-full transition hover:bg-secondary disabled:opacity-30";
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Link href="/size-guides/new" className={cn(buttonVariants())}><Plus className="size-4" /> {t("add")}</Link>
      </div>
      {guides.length === 0 ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-border py-16 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-border rounded-[var(--radius-card)] border border-border">
          {guides.map((g, i) => {
            const used = g.usedBy.categories + g.usedBy.products;
            return (
              <li key={g.id} className="flex items-center gap-3 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-gold-soft text-gold"><Ruler className="size-5" strokeWidth={1.7} /></span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-semibold">{g.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("summary", { sizes: g.rows.length, columns: g.columns.length })}
                    {" · "}
                    {used ? t("usedBy", { categories: g.usedBy.categories, products: g.usedBy.products }) : t("unused")}
                    {g.rows.some((r) => r.heightMin !== null || r.weightMin !== null) ? ` · ${t("withFinder")}` : ""}
                  </p>
                </div>
                <form action={moveSizeGuideAction.bind(null, g.id, -1)}><button type="submit" aria-label={t("moveUp")} disabled={i === 0} className={round}><ArrowUp className="size-4" /></button></form>
                <form action={moveSizeGuideAction.bind(null, g.id, 1)}><button type="submit" aria-label={t("moveDown")} disabled={i === guides.length - 1} className={round}><ArrowDown className="size-4" /></button></form>
                <Link href={`/size-guides/${g.id}`} aria-label={t("editTitle")} className={round}><Pencil className="size-4" strokeWidth={1.8} /></Link>
                <form action={deleteSizeGuideAction.bind(null, g.id)}><DeleteButton /></form>
              </li>
            );
          })}
        </ul>
      )}
      <p className="max-w-2xl text-xs text-muted-foreground">{t("howItWorks")}</p>
    </div>
  );
}
