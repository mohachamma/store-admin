"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import type { RatesTarget } from "@/lib/api/types";

export async function saveTrackingUrlsAction(urls: Record<string, string>): Promise<"ok" | "invalid" | "error"> {
  try {
    await api.setTrackingUrls(await requireSession(), urls);
    revalidatePath("/settings/shipping");
    return "ok";
  } catch (e) {
    return (e as { status?: number }).status === 422 ? "invalid" : "error";
  }
}

export async function setDeliveryAction(provider: string): Promise<boolean> {
  try {
    await api.setDelivery(await requireSession(), provider);
    revalidatePath("/settings/shipping");
    return true;
  } catch {
    return false;
  }
}

export async function setCustomCompaniesAction(names: string[]): Promise<"ok" | "duplicate" | "error"> {
  try {
    await api.setCustomCompanies(await requireSession(), names);
    revalidatePath("/settings/shipping");
    return "ok";
  } catch (e) {
    return (e as { status?: number }).status === 422 ? "duplicate" : "error";
  }
}

export type ImportState = { ok: true; updated: number; missing: number[] } | { ok: false; error: "noPriceList" | "noKeys" | "forbidden" | "timeout" | "failed" } | null;

/** Copy the active company's price list into our wilaya table (fees, costs or both). */
export async function importRatesAction(target: RatesTarget): Promise<ImportState> {
  try {
    const r = await api.importRates(await requireSession(), target);
    revalidatePath("/settings/shipping");
    revalidatePath("/profit");
    return { ok: true, updated: r.updated, missing: r.missing };
  } catch (e) {
    const { status, code } = e as { status?: number; code?: string };
    return { ok: false, error: code === "no_price_list" ? "noPriceList" : code === "delivery_not_configured" ? "noKeys" : status === 403 ? "forbidden" : status === 504 ? "timeout" : "failed" };
  }
}

export async function setAutoRatesAction(value: "off" | RatesTarget): Promise<boolean> {
  try {
    await api.setAutoRates(await requireSession(), value);
    revalidatePath("/settings/shipping");
    return true;
  } catch {
    return false;
  }
}
