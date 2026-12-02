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

const MAX_LOGO = 3 * 1024 * 1024;

export async function saveBrandAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("settings");
  const tf = await getTranslations("form");
  const name = String(form.get("name") ?? "").trim();
  if (!name || name.length > 40) return { error: t("brand.nameRequired") };
  try {
    let logoUrl: string | null = String(form.get("logoUrl") ?? "") || null;
    const file = form.get("logo");
    if (file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/") || file.size > MAX_LOGO) return { error: tf("uploadFailed") };
      logoUrl = await api.uploadImage(token, file);
    }
    let iconUrl: string | null = String(form.get("iconUrl") ?? "") || null;
    const icon = form.get("icon");
    if (icon instanceof File && icon.size > 0) {
      if (!icon.type.startsWith("image/") || icon.size > MAX_LOGO) return { error: tf("uploadFailed") };
      iconUrl = await api.uploadImage(token, icon);
    }
    await api.saveStoreBrand(token, { name, logoUrl, iconUrl });
  } catch {
    return { error: tf("saveFailed") };
  }
  revalidatePath("/settings");
  return { ok: true, at: Date.now() };
}
