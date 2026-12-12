import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthShell } from "../login/AuthShell";
import { ForgotForm } from "./ForgotForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("password"))("forgotTitle") };
}

export default async function ForgotPasswordPage() {
  const t = await getTranslations("password");
  return (
    <AuthShell title={t("forgotTitle")} subtitle={t("forgotText")}>
      <ForgotForm />
    </AuthShell>
  );
}
