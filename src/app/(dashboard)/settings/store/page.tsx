import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { StoreInfoForm } from "./StoreInfoForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("store") };
}

export default async function StoreInfoPage() {
  const token = await requireSession();
  const [t, info] = await Promise.all([getTranslations("pagesAdmin"), api.getStoreInfo(token)]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("contactTitle")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("contactHint")}</p>
      </div>
      <Card className="max-w-2xl">
        <CardContent>
          <StoreInfoForm value={info} />
        </CardContent>
      </Card>
    </div>
  );
}
