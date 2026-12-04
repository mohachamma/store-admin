import { TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LazySection } from "@/components/ui/lazy-section";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { DeliveryCompanyForm } from "./DeliveryCompanyForm";
import { FreeShippingForm } from "./FreeShippingForm";
import { ShippingTable } from "./ShippingTable";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("shipping"))("title") };
}

async function FreeSection({ token }: { token: string }) {
  return <FreeShippingForm value={(await api.getShipping(token)).freeShippingOver} />;
}
async function CompanySection({ token }: { token: string }) {
  return <DeliveryCompanyForm delivery={await api.getDelivery(token)} />;
}
async function FeesSection({ token }: { token: string }) {
  return <ShippingTable wilayas={(await api.getShipping(token)).wilayas} />;
}

/** Each section loads only when opened (`?open=`): the 58-wilaya table is the heavy one. */
export default async function ShippingPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const token = await requireSession();
  const { open } = await searchParams;
  const [t, td] = await Promise.all([getTranslations("shipping"), getTranslations("delivery")]);
  const base = "/settings/shipping";
  return (
    <div className="space-y-4">
      <div className="mb-2">
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <p className="flex items-start gap-2 rounded-2xl bg-amber-400/10 px-4 py-3 text-xs text-amber-200 light:bg-amber-50 light:text-amber-900">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {t("placeholderWarning")}
      </p>
      <LazySection id="fees" basePath={base} open={open} title={t("fees")}>
        <FeesSection token={token} />
      </LazySection>
      <LazySection id="free" basePath={base} open={open} title={t("freeTitle")} hint={t("freeHint")}>
        <FreeSection token={token} />
      </LazySection>
      <LazySection id="company" basePath={base} open={open} title={td("title")} hint={td("hint")}>
        <CompanySection token={token} />
      </LazySection>
    </div>
  );
}
