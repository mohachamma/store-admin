"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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

/** Deletes the customer for good, then back to the list. A team member's account is refused (remove it from the team first). */
export async function deleteCustomerAction(id: string): Promise<{ error?: string } | null> {
  const token = await requireSession();
  try {
    await api.deleteCustomer(token, id);
  } catch (e) {
    const t = await getTranslations("customers");
    return { error: t((e as { code?: string }).code === "team_member" ? "deleteTeamMember" : "errors.generic") };
  }
  revalidatePath("/customers");
  redirect("/customers");
}
