"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

const fail = async (e: unknown): Promise<FormState> => {
  const t = await getTranslations("orders.errors");
  const status = (e as { status?: number }).status;
  return { error: status === 409 ? t("conflict") : status === 504 ? t("deliveryTimeout") : status === 502 ? t("deliveryFailed") : t("generic") };
};

/** Confirm a pending order: saves the tracking number and erases the customer's personal data. */
export async function confirmOrderAction(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  // With a delivery company set up the form sends no tracking number: the server creates the parcel itself.
  const auto = form.get("auto") === "1";
  const tracking = String(form.get("trackingNumber") ?? "").trim();
  if (!auto && !tracking) return { error: (await getTranslations("orders.errors"))("trackingRequired") };
  try {
    const done = await api.confirmOrder(token, id, auto ? { company: "auto" } : { company: String(form.get("company") ?? "").trim() || "manual", trackingNumber: tracking }, await getLocale());
    // The customer's phone is erased now: offer the tracking message once. No revalidation here, or the page would re-render
    // (the order is no longer pending) and the message would disappear; the form refreshes the page when the owner is done with it.
    if (done.whatsappTrackingUrl) return { ok: true, at: Date.now(), whatsappUrl: done.whatsappTrackingUrl };
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/orders");
  revalidatePath(`/orders/${id}`);
  return { ok: true, at: Date.now() };
}

export async function setStatusAction(id: string, status: "shipped" | "delivered" | "returned" | "cancelled") {
  const token = await requireSession();
  await api.setOrderStatus(token, id, status, await getLocale());
  revalidatePath(`/orders/${id}`);
  revalidatePath("/orders");
  revalidatePath("/");
}

export async function refreshTrackingAction(id: string) {
  let problem: "gone" | "failed" | null = null;
  try {
    await api.refreshTracking(await requireSession(), id);
  } catch (e) {
    // Shown on the order page instead of the "unexpected error" screen.
    problem = (e as { code?: string }).code === "parcel_not_found" ? "gone" : "failed";
  }
  revalidatePath(`/orders/${id}`);
  if (problem) redirect(`/orders/${id}?track=${problem}`);
}

// Notifications (polled from the browser through these actions: the token never leaves the server).
// A failed check (API hiccup, expired sign-in) returns null: the bell simply tries again 20 s later,
// instead of throwing from the server (which was reported as a crash of whatever page was open).
export async function eventsAction() {
  try {
    return await api.getEvents(await requireSession());
  } catch {
    return null;
  }
}
export async function readEventsAction() {
  await api.markEventsRead(await requireSession());
}

/** Delete an order for good (the owner's choice). Pending/confirmed orders give their stock back first (server side). */
export async function deleteOrderAction(id: string) {
  const token = await requireSession();
  await api.deleteOrder(token, id);
  revalidatePath("/orders");
  revalidatePath("/");
  redirect("/orders");
}
