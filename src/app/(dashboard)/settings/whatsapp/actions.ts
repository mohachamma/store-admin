"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

export async function saveWhatsappMessagesAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("pagesAdmin");
  const text = (k: string, l: string) => String(form.get(`${k}_${l}`) ?? "").trim();
  const group = (k: string) => ({ ar: text(k, "ar"), fr: text(k, "fr"), en: text(k, "en") });
  try {
    await api.saveWhatsappMessages(token, { ask: group("ask"), confirm: group("confirm"), tracking: group("tracking"), backInStock: group("backInStock") });
  } catch {
    return { error: t("errors.generic") };
  }
  revalidatePath("/settings/whatsapp");
  return { ok: true, at: Date.now() };
}
