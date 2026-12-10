"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { readI18n } from "@/components/form/fields";
import { colorKeyFromAnyLanguage } from "@/lib/color-lookup";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import type { AdminWhyUs } from "@/lib/api/types";
import { requireSession } from "@/lib/auth";
import { ICONS, WHY_SLOTS } from "./home-constants";

const MAX_IMAGE = 3 * 1024 * 1024;

const arabicMissing = (v: { ar: string; fr: string; en: string }) => !v.ar && !!(v.fr || v.en);

// ---- Why us -------------------------------------------------------------------------------------------------------
export async function saveWhyUsAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("homeSections");
  const tf = await getTranslations("form");
  const title = readI18n(form, "title");
  if (!title.ar) return { error: t("whyTitleRequired") };
  const items: AdminWhyUs["items"] = [];
  for (let i = 0; i < WHY_SLOTS; i++) {
    const itemTitle = readI18n(form, `item${i}title`);
    const text = readI18n(form, `item${i}text`);
    if (!itemTitle.ar && !itemTitle.fr && !itemTitle.en && !text.ar && !text.fr && !text.en) continue; // empty slot
    if (!itemTitle.ar || arabicMissing(text)) return { error: t("arabicNeeded") };
    const icon = String(form.get(`item${i}icon`) ?? "star");
    items.push({ icon: (ICONS as readonly string[]).includes(icon) ? (icon as AdminWhyUs["items"][number]["icon"]) : "star", title: itemTitle, text });
  }
  try {
    await api.saveWhyUs(token, { enabled: form.get("enabled") === "on", title, items });
  } catch {
    return { error: tf("saveFailed") };
  }
  revalidatePath("/storefront/home");
  return { ok: true, at: Date.now() };
}

// ---- Category cards -----------------------------------------------------------------------------------------------
export async function saveCardAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("homeSections");
  const tf = await getTranslations("form");
  const title = readI18n(form, "title");
  const subtitle = readI18n(form, "subtitle");
  if (!title.ar) return { error: t("cardTitleRequired") };
  if (arabicMissing(subtitle)) return { error: t("arabicNeeded") };
  try {
    let imageUrl = String(form.get("imageUrl") ?? "");
    const file = form.get("image");
    if (file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/") || file.size > MAX_IMAGE) return { error: tf("uploadFailed") };
      imageUrl = await api.uploadImage(token, file);
    }
    if (!imageUrl) return { error: t("imageRequired") };
    await api.saveHomeCard(token, String(form.get("id") ?? "") || null, {
      title,
      subtitle,
      imageUrl,
      href: String(form.get("href") ?? "").trim() || null,
      isActive: form.get("isActive") === "on",
    });
  } catch {
    return { error: tf("saveFailed") };
  }
  revalidatePath("/storefront/home");
  return { ok: true, at: Date.now() };
}
export async function deleteCardAction(id: string) {
  await api.deleteHomeCard(await requireSession(), id);
  revalidatePath("/storefront/home");
}
export async function moveCardAction(id: string, direction: -1 | 1) {
  await api.moveHomeCard(await requireSession(), id, direction);
  revalidatePath("/storefront/home");
}

// ---- Looks --------------------------------------------------------------------------------------------------------
export async function saveLookAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("looks");
  const tf = await getTranslations("form");
  const alt = readI18n(form, "alt");
  const name = readI18n(form, "name");
  if (arabicMissing(alt) || arabicMissing(name)) return { error: t("arabicNeeded") };
  const pctRaw = String(form.get("discountPercent") ?? "").trim();
  const pct = pctRaw ? Number(pctRaw) : null;
  if (pct !== null && !(Number.isInteger(pct) && pct >= 1 && pct <= 90)) return { error: t("percentInvalid") };
  // A color typed in Arabic, French or English is stored by its common key ("أسود" → black), like on products.
  const colorKey = (v: FormDataEntryValue) => {
    const typed = String(v).trim();
    return typed ? colorKeyFromAnyLanguage(typed) ?? typed : null;
  };
  const colors = form.getAll("productColors").map(colorKey);
  try {
    // Color versions: other photos of the same model; rows without a photo are skipped.
    const versions: { imageUrl: string; colors: (string | null)[] }[] = [];
    for (const key of form.getAll("versionKeys").map(String).slice(0, 12)) {
      let url = String(form.get(`v_${key}Url`) ?? "");
      const vf = form.get(`v_${key}`);
      if (vf instanceof File && vf.size > 0) {
        if (!vf.type.startsWith("image/") || vf.size > MAX_IMAGE) return { error: tf("uploadFailed") };
        url = await api.uploadImage(token, vf);
      }
      // An empty color = this piece is worn as in the main photo.
      if (url) versions.push({ imageUrl: url, colors: form.getAll(`v_${key}_colors`).map((v, k) => colorKey(v) ?? colors[k] ?? null).slice(0, 12) });
    }
    let imageUrl = String(form.get("imageUrl") ?? "");
    const file = form.get("image");
    if (file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/") || file.size > MAX_IMAGE) return { error: tf("uploadFailed") };
      imageUrl = await api.uploadImage(token, file);
    }
    if (!imageUrl) return { error: t("imageRequired") };
    await api.saveLook(token, String(form.get("id") ?? "") || null, {
      imageUrl,
      alt,
      collectionId: String(form.get("collectionId") ?? "") || null,
      productIds: form.getAll("productIds").map(String).slice(0, 12),
      productColors: colors.slice(0, 12),
      name,
      discountPercent: pct,
      versions,
      isPublished: form.get("isPublished") === "on",
    });
  } catch {
    return { error: tf("saveFailed") };
  }
  revalidatePath("/storefront/home");
  return { ok: true, at: Date.now() };
}
export async function deleteLookAction(id: string) {
  await api.deleteLook(await requireSession(), id);
  revalidatePath("/storefront/home");
}
export async function moveLookAction(id: string, direction: -1 | 1) {
  await api.moveLook(await requireSession(), id, direction);
  revalidatePath("/storefront/home");
}

// ---- Newsletter ---------------------------------------------------------------------------------------------------
export async function saveNewsletterAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("homeSections");
  const tf = await getTranslations("form");
  const title = readI18n(form, "title");
  const subtitle = readI18n(form, "subtitle");
  const button = readI18n(form, "button");
  if (!title.ar || !button.ar) return { error: t("newsletterRequired") };
  if (arabicMissing(subtitle)) return { error: t("arabicNeeded") };
  try {
    await api.saveNewsletter(token, { enabled: form.get("enabled") === "on", title, subtitle, button });
  } catch {
    return { error: tf("saveFailed") };
  }
  revalidatePath("/storefront/home");
  return { ok: true, at: Date.now() };
}
export async function deleteSubscriberAction(id: string) {
  await api.deleteSubscriber(await requireSession(), id);
  revalidatePath("/storefront/home");
}

// ---- Women's and men's pages --------------------------------------------------------------------------------------
async function saveAudiencePage(kind: "women" | "men" | "kids", form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations(kind === "women" ? "womenPage" : kind === "men" ? "menPage" : "kidsPage");
  const tf = await getTranslations("form");
  const title = readI18n(form, "title");
  const subtitle = readI18n(form, "subtitle");
  if (!title.ar) return { error: t("titleRequired") };
  if (arabicMissing(subtitle)) return { error: t("arabicNeeded") };
  try {
    let heroUrl: string | null = String(form.get("heroUrl") ?? "") || null;
    const file = form.get("hero");
    if (file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/") || file.size > MAX_IMAGE) return { error: tf("uploadFailed") };
      heroUrl = await api.uploadImage(token, file);
    }
    const input = { enabled: form.get("enabled") === "on", title, subtitle, heroUrl };
    if (kind === "women") await api.saveWomenPage(token, input);
    else if (kind === "men") await api.saveMenPage(token, input);
    else await api.saveKidsPage(token, input);
  } catch {
    return { error: tf("saveFailed") };
  }
  revalidatePath("/storefront/audiences");
  return { ok: true, at: Date.now() };
}

export async function saveWomenPageAction(_prev: FormState, form: FormData): Promise<FormState> {
  return saveAudiencePage("women", form);
}

export async function saveKidsPageAction(_prev: FormState, form: FormData): Promise<FormState> {
  return saveAudiencePage("kids", form);
}

export async function saveMenPageAction(_prev: FormState, form: FormData): Promise<FormState> {
  return saveAudiencePage("men", form);
}
