"use server";

import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { api } from "@/lib/api";
import { clearSession, safeNext, setSession } from "@/lib/auth";

export type LoginState = { error?: "invalid" | "notAdmin" | "error" | "limited"; email?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "invalid", email };

  let result;
  try {
    result = await api.login(email, password);
  } catch {
    return { error: "error", email };
  }
  if (result === "invalid") return { error: "invalid", email };
  if (result === "forbidden") return { error: "notAdmin", email };
  if (result === "limited") return { error: "limited", email };

  await setSession(result.accessToken, result.expiresIn);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await clearSession();
  redirect("/login");
}

export type ForgotState = { sent?: boolean; error?: "email" | "limited" | "error" };

export async function forgotPassword(_prev: ForgotState, form: FormData): Promise<ForgotState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "email" };
  try {
    await api.forgotPassword(email, await getLocale());
  } catch (e) {
    return { error: (e as { status?: number }).status === 429 ? "limited" : "error" };
  }
  return { sent: true };
}

export type ResetState = { error?: "short" | "mismatch" | "invalidLink" | "weak" | "pwned" | "limited" | "notAdmin" | "error" };

/** New password from the emailed link, then straight into the dashboard (team members only). */
export async function resetPassword(_prev: ResetState, form: FormData): Promise<ResetState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 72) return { error: "short" };
  if (password !== String(form.get("confirm") ?? "")) return { error: "mismatch" };
  let email: string;
  try {
    email = (await api.resetPassword(token, password)).email;
  } catch (e) {
    const { status, code } = e as { status?: number; code?: string };
    return { error: status === 401 || code === "invalid_link" ? "invalidLink" : code === "pwned_password" ? "pwned" : status === 422 ? "weak" : status === 429 ? "limited" : "error" };
  }
  const result = await api.login(email, password).catch(() => "invalid" as const);
  if (result === "forbidden") return { error: "notAdmin" };
  if (typeof result === "string") redirect("/login");
  await setSession(result.accessToken, result.expiresIn);
  redirect("/");
}
