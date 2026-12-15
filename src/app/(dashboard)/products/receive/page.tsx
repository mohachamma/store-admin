import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireSession } from "@/lib/auth";
import { ReceiveBoard } from "./ReceiveBoard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("receive") };
}

/** Goods received: scan every piece, check the list, then add it all to the stock in one tap. */
export default async function ReceivePage() {
  await requireSession();
  const t = await getTranslations("receive");
  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <ReceiveBoard />
    </div>
  );
}
