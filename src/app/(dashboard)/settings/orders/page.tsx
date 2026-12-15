import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { OrderSettingsForm } from "./OrderSettingsForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("orderSettings") };
}

/** How long a pending order waits for the owner before it is cancelled by itself (stock back on sale). */
export default async function OrderSettingsPage() {
  const token = await requireSession();
  const [t, settings] = await Promise.all([getTranslations("orderSettings"), api.getOrderSettings(token)]);
  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <div className="rounded-[var(--radius-card)] border border-border/60 bg-card p-5 shadow-[var(--shadow-card)] backdrop-blur-xl">
        <OrderSettingsForm hours={settings.pendingHours} />
      </div>
      <ul className="list-disc space-y-1 ps-5 text-xs text-muted-foreground">
        <li>{t("note1")}</li>
        <li>{t("note2")}</li>
        <li>{t("note3")}</li>
      </ul>
    </div>
  );
}
