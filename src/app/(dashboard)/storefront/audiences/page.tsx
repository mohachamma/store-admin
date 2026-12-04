import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Collapsible } from "@/components/ui/collapsible";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { AudiencePageForm } from "./AudiencePageForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("audiences") };
}

/** The Women's and Men's pages of the storefront: visibility, title, subtitle and cover (their products come from each product's "who is it for" field). */
export default async function AudiencesPage() {
  const token = await requireSession();
  const [t, tw, tm, women, men] = await Promise.all([getTranslations("audiencesPage"), getTranslations("womenPage"), getTranslations("menPage"), api.getWomenPage(token), api.getMenPage(token)]);
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <Collapsible title={tw("title")} hint={tw("hint")}>
        <AudiencePageForm kind="women" value={women} />
      </Collapsible>
      <Collapsible title={tm("title")} hint={tm("hint")}>
        <AudiencePageForm kind="men" value={men} />
      </Collapsible>
    </div>
  );
}
