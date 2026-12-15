import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { StockCount } from "./StockCount";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("stocktake") };
}

/** Stock count with the scanner: what is really on the shelves vs what the dashboard says. */
export default async function StocktakePage() {
  const token = await requireSession();
  const [t, locale, categories] = await Promise.all([getTranslations("stocktake"), getLocale(), api.listCategories(token).catch(() => [])]);
  const nameOf = (n: { ar: string; fr: string }) => (locale === "fr" ? n.fr : n.ar) || n.ar || n.fr;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <StockCount categories={categories.map((c) => ({ id: c.id, name: nameOf(c.name), depth: c.depth }))} />
    </div>
  );
}
