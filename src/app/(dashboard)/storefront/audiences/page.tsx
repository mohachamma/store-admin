import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LazySection } from "@/components/ui/lazy-section";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { AudiencePageForm } from "./AudiencePageForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("audiences") };
}

async function AudienceSection({ kind, token }: { kind: "women" | "men" | "kids"; token: string }) {
  return <AudiencePageForm kind={kind} value={kind === "women" ? await api.getWomenPage(token) : kind === "men" ? await api.getMenPage(token) : await api.getKidsPage(token)} />;
}

export default async function AudiencesPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const token = await requireSession();
  const { open } = await searchParams;
  const [t, tw, tm, tk] = await Promise.all([getTranslations("audiencesPage"), getTranslations("womenPage"), getTranslations("menPage"), getTranslations("kidsPage")]);
  const base = "/storefront/audiences";
  return (
    <div className="space-y-4">
      <div className="mb-2">
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <LazySection id="women" basePath={base} open={open} title={tw("title")} hint={tw("hint")}>
        <AudienceSection kind="women" token={token} />
      </LazySection>
      <LazySection id="men" basePath={base} open={open} title={tm("title")} hint={tm("hint")}>
        <AudienceSection kind="men" token={token} />
      </LazySection>
      <LazySection id="kids" basePath={base} open={open} title={tk("title")} hint={tk("hint")}>
        <AudienceSection kind="kids" token={token} />
      </LazySection>
    </div>
  );
}
