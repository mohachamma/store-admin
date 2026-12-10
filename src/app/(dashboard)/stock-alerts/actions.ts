"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

const clean = (ids: string[]) => ids.filter((id) => /^[\w-]{1,64}$/.test(id)).slice(0, 200);

/** The owner sent the WhatsApp message: the request is closed and the customer's number erased. */
export async function markNotifiedAction(ids: string[]) {
  const token = await requireSession();
  const list = clean(ids);
  if (list.length) await api.markStockAlertsNotified(token, list);
  revalidatePath("/stock-alerts");
}

export async function deleteAlertsAction(ids: string[]) {
  const token = await requireSession();
  const list = clean(ids);
  if (list.length) await api.deleteStockAlerts(token, list);
  revalidatePath("/stock-alerts");
}
