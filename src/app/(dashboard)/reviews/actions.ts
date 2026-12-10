"use server";

import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

const ok = (id: string) => /^[\w-]{1,64}$/.test(id);

export async function setReviewStatusAction(id: string, status: "published" | "hidden") {
  const token = await requireSession();
  if (!ok(id)) return;
  await api.updateReview(token, id, { status }, await getLocale());
  revalidatePath("/reviews");
}

export async function replyReviewAction(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("reviews");
  if (!ok(id)) return { error: t("errors.generic") };
  const reply = String(form.get("reply") ?? "").trim().slice(0, 1000);
  try {
    await api.updateReview(token, id, { reply: reply || null }, await getLocale());
  } catch {
    return { error: t("errors.generic") };
  }
  revalidatePath("/reviews");
  return { ok: true, at: Date.now() };
}

export async function deleteReviewAction(id: string) {
  const token = await requireSession();
  if (!ok(id)) return;
  await api.deleteReview(token, id);
  revalidatePath("/reviews");
}

export async function saveReviewSettingsAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("reviews");
  try {
    await api.saveReviewSettings(token, { enabled: form.get("enabled") === "on", autoPublish: form.get("autoPublish") === "on" });
  } catch {
    return { error: t("errors.generic") };
  }
  revalidatePath("/reviews");
  return { ok: true, at: Date.now() };
}
