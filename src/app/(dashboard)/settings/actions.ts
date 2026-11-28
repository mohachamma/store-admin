"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

export async function inviteAdminAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("settings");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: t("errors.email") };
  try {
    await api.inviteAdmin(token, email);
  } catch {
    return { error: t("errors.generic") };
  }
  revalidatePath("/settings");
  return { ok: true, at: Date.now() };
}

export async function removeAdminAction(id: string) {
  try {
    await api.removeAdmin(await requireSession(), id);
  } catch {
    /* refused (yourself / the last admin): the list simply stays as it is */
  }
  revalidatePath("/settings");
}
