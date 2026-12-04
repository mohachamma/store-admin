import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { WhatsappMessagesForm } from "./WhatsappMessagesForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("whatsapp") };
}

export default async function WhatsappPage() {
  const token = await requireSession();
  const [t, messages] = await Promise.all([getTranslations("pagesAdmin"), api.getWhatsappMessages(token)]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("wa.title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("wa.hint")}</p>
      </div>
      <Card className="max-w-2xl">
        <CardContent>
          <WhatsappMessagesForm value={messages} />
        </CardContent>
      </Card>
    </div>
  );
}
