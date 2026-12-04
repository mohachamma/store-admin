import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Collapsible } from "@/components/ui/collapsible";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { AnnouncementForm } from "./AnnouncementForm";
import { HomeSections } from "./HomeSections";
import { SlidesSection } from "./SlidesSection";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("content"))("title") };
}

export default async function ContentPage() {
  const token = await requireSession();
  const [t, content] = await Promise.all([getTranslations("content"), api.getSiteContent(token)]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <Collapsible title={t("announcementSection")} hint={t("announcementSectionHint")}>
        <AnnouncementForm content={content} />
      </Collapsible>
      <SlidesSection token={token} />
      <HomeSections token={token} />
    </div>
  );
}
