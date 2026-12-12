"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPassword, type ResetState } from "../login/actions";

/** Takes the recovery session from the link (then removes it from the address bar) and saves the new password. */
export function ResetForm() {
  const t = useTranslations("password");
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPassword, {});

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const found = hash.get("type") === "recovery" ? hash.get("access_token") : null;
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    // The address can only be read in the browser, after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(found);
  }, []);

  if (token === undefined) return <Loader2 className="mt-8 animate-spin text-muted-foreground" />;
  if (!token || state.error === "invalidLink") {
    return (
      <div className="mt-8 space-y-4">
        <p role="alert" className="text-sm text-destructive">{t("errors.invalidLink")}</p>
        <Link href="/forgot-password" className="block text-center text-sm underline underline-offset-4">{t("askAgain")}</Link>
      </div>
    );
  }
  return (
    <form action={action} className="mt-8 space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />
      <div className="space-y-2">
        <Label htmlFor="password">{t("newPassword")}</Label>
        <Input id="password" name="password" type="password" dir="ltr" autoComplete="new-password" required minLength={8} maxLength={72} />
        <p className="text-[11px] text-muted-foreground">{t("hint")}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm">{t("confirm")}</Label>
        <Input id="confirm" name="confirm" type="password" dir="ltr" autoComplete="new-password" required minLength={8} maxLength={72} />
      </div>
      {state.error ? <p role="alert" className="text-sm text-destructive">{t(`errors.${state.error}`)}</p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : null}
        {t("save")}
      </Button>
    </form>
  );
}
