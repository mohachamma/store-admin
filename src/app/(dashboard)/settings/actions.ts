"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { FormState } from "@/components/form/FormSheet";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import type { AdminPermission, AdminRole } from "@/lib/api/types";
import { PERMISSIONS, ROLES } from "@/lib/roles";

export async function inviteAdminAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("settings");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: t("errors.email") };
  const { role, permissions, ownProductsOnly } = accessFrom(form);
  const password = form.get("mode") === "password" ? String(form.get("password") ?? "") : undefined;
  if (password !== undefined && (password.length < 8 || password.length > 72)) return { error: t("errors.password") };
  try {
    await api.inviteAdmin(token, email, role, permissions, password, ownProductsOnly);
  } catch (e) {
    const { status, code } = e as { status?: number; code?: string };
    if (code === "email_taken") return { error: t("errors.emailTaken") };
    if (code === "pwned_password") return { error: t("errors.pwned") };
    if (code === "weak_password" || status === 422) return { error: t("errors.password") };
    return { error: status === 409 ? t("errors.alreadyMember") : t("errors.generic") };
  }
  revalidatePath("/settings");
  return { ok: true, at: Date.now() };
}

const ROLE_SET = new Set<string>(ROLES);
const PERM_SET = new Set<string>(PERMISSIONS);
function accessFrom(form: FormData): { role: AdminRole; permissions: AdminPermission[]; ownProductsOnly: boolean } {
  const r = String(form.get("role") ?? "custom");
  const role = (ROLE_SET.has(r) ? r : "custom") as AdminRole;
  const permissions = form.getAll("permissions").map(String).filter((p) => PERM_SET.has(p)) as AdminPermission[];
  return { role, permissions, ownProductsOnly: role !== "owner" && form.get("ownProductsOnly") === "1" };
}

export async function setAccessAction(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("team");
  const { role, permissions, ownProductsOnly } = accessFrom(form);
  try {
    await api.setAdminAccess(token, id, role, permissions, ownProductsOnly);
  } catch (e) {
    const code = (e as { code?: string }).code;
    return { error: code === "last_manager" ? t("errors.lastManager") : code === "own_access" ? t("errors.own") : t("errors.generic") };
  }
  revalidatePath("/settings/team");
  return { ok: true, at: Date.now() };
}

export async function setPasswordAction(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("team");
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 72) return { error: t("errors.password") };
  try {
    await api.setAdminPassword(token, id, password);
  } catch (e) {
    const { status, code } = e as { status?: number; code?: string };
    if (code === "pwned_password") return { error: t("errors.pwned") };
    return { error: status === 403 ? t("errors.ownerPassword") : code === "weak_password" || status === 422 ? t("errors.password") : t("errors.generic") };
  }
  return { ok: true, at: Date.now() };
}

export async function removeAdminAction(id: string) {
  try {
    await api.removeAdmin(await requireSession(), id);
  } catch {
    /* refused (yourself / the last admin): the list simply stays as it is */
  }
  revalidatePath("/settings");
}

const MAX_LOGO = 3 * 1024 * 1024;

export async function saveBrandAction(_prev: FormState, form: FormData): Promise<FormState> {
  const token = await requireSession();
  const t = await getTranslations("settings");
  const tf = await getTranslations("form");
  const name = String(form.get("name") ?? "").trim();
  if (!name || name.length > 40) return { error: t("brand.nameRequired") };
  try {
    let logoUrl: string | null = String(form.get("logoUrl") ?? "") || null;
    const file = form.get("logo");
    if (file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/") || file.size > MAX_LOGO) return { error: tf("uploadFailed") };
      logoUrl = await api.uploadImage(token, file);
    }
    let iconUrl: string | null = String(form.get("iconUrl") ?? "") || null;
    const icon = form.get("icon");
    if (icon instanceof File && icon.size > 0) {
      if (!icon.type.startsWith("image/") || icon.size > MAX_LOGO) return { error: tf("uploadFailed") };
      iconUrl = await api.uploadImage(token, icon);
    }
    await api.saveStoreBrand(token, { name, logoUrl, iconUrl });
  } catch {
    return { error: tf("saveFailed") };
  }
  revalidatePath("/settings");
  return { ok: true, at: Date.now() };
}
