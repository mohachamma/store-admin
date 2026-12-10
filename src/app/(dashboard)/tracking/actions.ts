"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { readI18n } from "@/components/form/fields";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import type { TrackingInput } from "@/lib/api/types";
import { requireSession } from "@/lib/auth";

const MOMENTS = ["placed", "confirmed", "delivered"] as const;

export async function saveTrackingAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("tracking");
  const tf = await getTranslations("form");
  const platform = (p: "meta" | "tiktok") => ({
    enabled: form.get(`${p}.enabled`) === "on",
    pixelId: String(form.get(`${p}.pixelId`) ?? "").replace(/\s+/g, "").trim(),
    testEventCode: String(form.get(`${p}.testEventCode`) ?? "").trim(),
  });
  const meta = platform("meta");
  const tiktok = { ...platform("tiktok"), pixelId: platform("tiktok").pixelId.toUpperCase() };
  if (meta.pixelId && !/^\d{5,20}$/.test(meta.pixelId)) return { error: t("errors.metaId") };
  if (tiktok.pixelId && !/^[A-Z0-9]{10,30}$/.test(tiktok.pixelId)) return { error: t("errors.tiktokId") };
  if ((meta.enabled && !meta.pixelId) || (tiktok.enabled && !tiktok.pixelId)) return { error: t("errors.idRequired") };
  const moment = String(form.get("purchaseOn") ?? "confirmed");
  const input: TrackingInput = {
    meta,
    tiktok,
    purchaseOn: (MOMENTS as readonly string[]).includes(moment) ? (moment as TrackingInput["purchaseOn"]) : "confirmed",
    consent: { required: form.get("consentRequired") === "on", text: readI18n(form, "consentText") },
  };
  try {
    await api.saveTracking(token, input);
  } catch (e) {
    return { error: (e as { status?: number }).status === 422 ? `${tf("saveFailed")} ${(e as Error).message}` : tf("saveFailed") };
  }
  revalidatePath("/tracking");
  return { ok: true, at: Date.now() };
}

/** Sends one test purchase to the platform (shown in its "Test events" tab). */
export async function testTrackingAction(platform: "meta" | "tiktok"): Promise<{ ok: boolean; error: string | null; code?: string }> {
  const token = await requireSession();
  try {
    return await api.testTracking(token, platform);
  } catch (e) {
    return { ok: false, error: (e as Error).message, code: (e as { code?: string }).code };
  }
}
