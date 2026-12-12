"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPassword, type ForgotState } from "../login/actions";

export function ForgotForm() {
  const t = useTranslations("password");
  const [state, action, pending] = useActionState<ForgotState, FormData>(forgotPassword, {});
  return (
    <div className="mt-8 space-y-4">
      {state.sent ? (
        <p role="status" className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">{t("sent")}</p>
      ) : (
        <form action={action} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">{t("email")}</Label>
            <Input id="email" name="email" type="email" dir="ltr" autoComplete="username" required />
          </div>
          {state.error ? <p role="alert" className="text-sm text-destructive">{t(`errors.${state.error}`)}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : null}
            {t("send")}
          </Button>
        </form>
      )}
      <Link href="/login" className="block text-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
        {t("backToLogin")}
      </Link>
    </div>
  );
}
