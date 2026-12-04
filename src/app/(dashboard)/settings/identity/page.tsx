import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { BrandForm } from "../BrandForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("identity") };
}

export default async function IdentityPage() {
  const token = await requireSession();
  const [t, brandSettings] = await Promise.all([getTranslations("settings"), api.getStoreBrand(token)]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("brand.title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("brand.hint")}</p>
      </div>
      <Card className="max-w-2xl">
        <CardContent>
          <BrandForm value={brandSettings} />
        </CardContent>
      </Card>
    </div>
  );
}
