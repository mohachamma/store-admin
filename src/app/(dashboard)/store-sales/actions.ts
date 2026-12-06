"use server";

import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

/** Records a sale made in the shop (date + time are Algeria time, UTC+1 all year). */
export async function recordStoreSaleAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("storeSales");
  const variantId = String(form.get("variantId") ?? "");
  const quantity = Number(form.get("quantity"));
  const unitPrice = Number(form.get("unitPrice"));
  const date = String(form.get("date") ?? "");
  const time = String(form.get("time") ?? "");
  if (!variantId) return { error: t("errors.pick") };
  if (!Number.isInteger(quantity) || quantity < 1) return { error: t("errors.quantity") };
  if (!Number.isInteger(unitPrice) || unitPrice < 0) return { error: t("errors.price") };
  const soldAt = /^\d{4}-\d{2}-\d{2}$/.test(date) && /^\d{2}:\d{2}$/.test(time) ? `${date}T${time}:00+01:00` : undefined;
  const note = String(form.get("note") ?? "").trim() || null;
  try {
    await api.addStoreSale(token, { variantId, quantity, unitPrice, soldAt, note }, await getLocale());
  } catch (e) {
    const err = e as { status?: number; code?: string };
    if (err.status === 409) return { error: t("errors.stock") };
    if (err.code === "future_date") return { error: t("errors.future") };
    return { error: t("errors.generic") };
  }
  revalidatePath("/store-sales");
  revalidatePath("/");
  return { ok: true, at: Date.now() };
}

export async function deleteStoreSaleAction(id: string) {
  const token = await requireSession();
  await api.deleteStoreSale(token, id);
  revalidatePath("/store-sales");
  revalidatePath("/");
}
