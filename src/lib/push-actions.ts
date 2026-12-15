"use server";

import { getLocale } from "next-intl/server";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";

export type PushActionResult = { ok: true } | { ok: false; code: string };

const fail = (e: unknown): { ok: false; code: string } => {
  const err = e as { status?: number; code?: string };
  return { ok: false, code: err.status && err.status < 500 ? (err.code ?? `http_${err.status}`) : "server" };
};

/** Saves this device's push subscription (notifications in the dashboard's language). */
export async function subscribePushAction(sub: { endpoint: string; keys: { p256dh: string; auth: string } }): Promise<PushActionResult> {
  try {
    const locale = (await getLocale()) === "fr" ? "fr" : "ar";
    await api.subscribePush(await requireSession(), { endpoint: String(sub.endpoint).slice(0, 1000), keys: { p256dh: String(sub.keys?.p256dh ?? ""), auth: String(sub.keys?.auth ?? "") }, locale });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function unsubscribePushAction(endpoint: string): Promise<PushActionResult> {
  try {
    await api.unsubscribePush(await requireSession(), String(endpoint).slice(0, 1000));
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function testPushAction(): Promise<{ ok: true; sent: number } | { ok: false; code: string }> {
  try {
    const r = await api.testPush(await requireSession());
    return { ok: true, sent: r.sent };
  } catch (e) {
    return fail(e);
  }
}
