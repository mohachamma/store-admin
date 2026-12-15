"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { MESSAGE_KEYS, type MessageKey } from "./keys";

/** Saves ONE message (the section the owner opened); the other texts are read back and sent unchanged. */
export async function saveWhatsappMessageAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("pagesAdmin");
  const key = String(form.get("key") ?? "") as MessageKey;
  if (!MESSAGE_KEYS.includes(key)) return { error: t("errors.generic") };
  const text = (l: string) => String(form.get(l) ?? "").trim();
  try {
    const current = await api.getWhatsappMessages(token);
    await api.saveWhatsappMessages(token, { ...current, [key]: { ar: text("ar"), fr: text("fr"), en: text("en") } });
  } catch {
    return { error: t("errors.generic") };
  }
  revalidatePath("/settings/whatsapp");
  return { ok: true, at: Date.now() };
}
