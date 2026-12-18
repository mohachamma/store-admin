import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { navFor } from "@/config/nav";
import { getAccess } from "@/lib/access";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("navGroups"))("settings") };
}

/** Settings index: one card per settings screen, each with a line saying what it is for. */
export default async function SettingsHub() {
  const [t, tn, access] = await Promise.all([getTranslations("settingsHub"), getTranslations("nav"), getAccess()]);
  const items = navFor(access.permissions, access.ownProductsOnly).find((g) => g.key === "settings")?.items ?? [];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {items.map(({ key, href, icon: Icon }) => (
          <li key={key}>
            <Link href={href} className="flex items-center gap-4 rounded-[var(--radius-card)] border border-border/60 bg-card p-4 shadow-[var(--shadow-card)] backdrop-blur-xl transition hover:-translate-y-0.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gold-soft text-gold"><Icon className="size-5" strokeWidth={1.7} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{tn(key)}</span>
                <span className="block text-xs text-muted-foreground">{t(`${key}Hint`)}</span>
              </span>
              <ChevronLeft className="size-4 shrink-0 text-muted-foreground ltr:rotate-180" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
