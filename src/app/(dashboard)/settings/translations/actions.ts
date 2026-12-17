"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

const text = (form: FormData, k: string) => String(form.get(k) ?? "").trim().slice(0, 80);

/** Add or correct a saved translation. */
export async function saveTermAction(_prev: FormState, form: FormData): Promise<FormState> {
  const t = await getTranslations("terms");
  const id = text(form, "id");
  const term = { ar: text(form, "ar"), fr: text(form, "fr"), en: text(form, "en") };
  if (!/[\u0600-\u06FF]/.test(term.ar)) return { error: t("errors.arabic") };
  if (!term.fr && !term.en) return { error: t("errors.empty") };
  try {
    const token = await requireSession();
    if (id) await api.updateTerm(token, id, term);
    else await api.learnTerm(token, term);
  } catch (e) {
    const code = (e as { code?: string }).code;
    return { error: t(code === "term_exists" ? "errors.exists" : code === "too_many_terms" ? "errors.tooMany" : "errors.server") };
  }
  revalidatePath("/settings/translations");
  return { ok: true, at: Date.now() };
}

export async function deleteTermAction(id: string): Promise<void> {
  try {
    await api.deleteTerm(await requireSession(), id);
  } catch {
    // Already gone: the list shows the truth.
  }
  revalidatePath("/settings/translations");
}
