import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { api } from "@/lib/api";
import { getPublicBrand } from "@/lib/brand";
import { requireSession } from "@/lib/auth";
import { LabelMaker } from "./LabelMaker";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("labels") };
}

/** Barcode labels to print and stick on the pieces (the supplier's code, or one the store makes). */
export default async function LabelsPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const token = await requireSession();
  const { product } = await searchParams;
  const productId = product && /^[\w-]{1,64}$/.test(product) ? product : undefined;
  const [t, locale, site] = await Promise.all([getTranslations("labels"), getLocale(), getPublicBrand()]);
  const initial = productId ? (await api.listVariants(token, { productId, limit: 100 }, locale).catch(() => null))?.items ?? [] : [];
  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <LabelMaker initial={initial} storeName={site.name} locale={locale} />
    </div>
  );
}
