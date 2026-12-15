"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

export async function saveOrderSettingsAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("orderSettings");
  const hours = Number(form.get("pendingHours"));
  if (!Number.isInteger(hours) || hours < 1 || hours > 720) return { error: t("range") };
  try {
    await api.saveOrderSettings(token, { pendingHours: hours });
  } catch {
    return { error: t("error") };
  }
  revalidatePath("/settings/orders");
  revalidatePath("/orders");
  return { ok: true, at: Date.now() };
}
