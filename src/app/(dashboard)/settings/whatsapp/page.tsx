import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LazySection } from "@/components/ui/lazy-section";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { MESSAGE_KEYS, type MessageKey } from "./keys";
import { WhatsappMessageForm } from "./WhatsappMessagesForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("whatsapp") };
}

/** One closed section per message: nothing is loaded until the owner opens the one he wants to change. */
export default async function WhatsappPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const { open } = await searchParams;
  const t = await getTranslations("pagesAdmin");
  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("wa.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("wa.hint")}</p>
      </div>
      {MESSAGE_KEYS.map((k) => (
        <LazySection key={k} id={k} basePath="/settings/whatsapp" open={open} title={t(`wa.${k}`)} hint={t(`wa.${k}Hint`)}>
          <MessageSection messageKey={k} />
        </LazySection>
      ))}
    </div>
  );
}

async function MessageSection({ messageKey }: { messageKey: MessageKey }) {
  const token = await requireSession();
  const messages = await api.getWhatsappMessages(token);
  return <WhatsappMessageForm messageKey={messageKey} value={messages[messageKey]} />;
}
