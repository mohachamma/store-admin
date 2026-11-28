"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

export async function saveNoteAction(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  try {
    await api.saveCustomerNote(token, id, note);
  } catch {
    return { error: (await getTranslations("customers"))("errors.generic") };
  }
  revalidatePath(`/customers/${id}`);
  revalidatePath("/customers");
  return { ok: true, at: Date.now() };
}
