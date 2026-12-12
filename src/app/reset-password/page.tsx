import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "../login/AuthShell";
import { ResetForm } from "./ResetForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("password"))("resetTitle") };
}

/** Opened from the reset email: the one-time session is after "#" in the address. */
export default async function ResetPasswordPage() {
  const t = await getTranslations("password");
  return (
    <AuthShell title={t("resetTitle")} subtitle={t("resetText")}>
      <ResetForm />
    </AuthShell>
  );
}
