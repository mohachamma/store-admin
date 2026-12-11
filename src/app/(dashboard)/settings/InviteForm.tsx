"use client";

import { Loader2, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inviteAdminAction } from "./actions";
import { AccessPicker } from "./team/AccessPicker";

export function InviteForm() {
  const t = useTranslations("settings");
  const [state, action, pending] = useActionState(inviteAdminAction, {});
  return (
    <form action={action} className="space-y-2">
      <div className="flex gap-2">
        <Input name="email" type="email" dir="ltr" required placeholder="name@example.com" aria-label={t("inviteEmail")} />
        <Button type="submit" disabled={pending} className="shrink-0">
          {pending ? <Loader2 className="animate-spin" /> : <UserPlus />} {t("invite")}
        </Button>
      </div>
      <AccessPicker />
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-emerald-400 light:text-emerald-700">{t("invited")}</p> : null}
    </form>
  );
}
