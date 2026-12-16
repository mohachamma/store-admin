import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { FeedLinks } from "./FeedLinks";
import { TrackingForm } from "./TrackingForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("tracking"))("title") };
}

export default async function TrackingPage() {
  const token = await requireSession();
  const [t, tracking] = await Promise.all([getTranslations("tracking"), api.getTracking(token)]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <TrackingForm value={tracking} />
      <FeedLinks base={(process.env.NEXT_PUBLIC_API_URL ?? "https://api.example.com").replace(/\/$/, "")} />
    </div>
  );
}
