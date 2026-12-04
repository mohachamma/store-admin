import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LazySection } from "@/components/ui/lazy-section";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { AnnouncementForm } from "./AnnouncementForm";
import { CardsSection, NewsletterSection, WhySection } from "./HomeSections";
import { LooksSection } from "./LooksSection";
import { SlidesSection } from "./SlidesSection";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("content"))("title") };
}

async function AnnouncementSection({ token }: { token: string }) {
  return <AnnouncementForm content={await api.getSiteContent(token)} />;
}

/** Sections stay closed and load nothing until opened (`?open=<id>`), so the page is short and cheap for the server. */
export default async function ContentPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const token = await requireSession();
  const { open } = await searchParams;
  const [t, ts, th, tl] = await Promise.all([getTranslations("content"), getTranslations("slides"), getTranslations("homeSections"), getTranslations("looks")]);
  const base = "/storefront/home";
  return (
    <div className="space-y-4">
      <div className="mb-2">
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <LazySection id="announcement" basePath={base} open={open} title={t("announcementSection")} hint={t("announcementSectionHint")}>
        <AnnouncementSection token={token} />
      </LazySection>
      <LazySection id="slides" basePath={base} open={open} title={ts("title")} hint={ts("hint")}>
        <SlidesSection token={token} />
      </LazySection>
      <LazySection id="cards" basePath={base} open={open} title={th("cardsTitle")} hint={th("cardsHint")}>
        <CardsSection token={token} />
      </LazySection>
      <LazySection id="looks" basePath={base} open={open} title={tl("title")} hint={tl("hint")}>
        <LooksSection token={token} />
      </LazySection>
      <LazySection id="why" basePath={base} open={open} title={th("whyTitle")} hint={th("whyHint")}>
        <WhySection token={token} />
      </LazySection>
      <LazySection id="newsletter" basePath={base} open={open} title={th("newsletterTitle")} hint={th("newsletterHint")}>
        <NewsletterSection token={token} />
      </LazySection>
    </div>
  );
}
