"use client";

import { RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { makePassword } from "../InviteForm";

/** New password for a member, shown in clear so the owner can pass it on. */
export function PasswordField() {
  const t = useTranslations("settings");
  const [value, setValue] = useState("");
  return (
    <div className="space-y-2">
      <Label htmlFor="member-password">{t("password")}</Label>
      <div className="flex gap-2">
        <Input id="member-password" name="password" type="text" dir="ltr" required minLength={8} maxLength={72} autoComplete="new-password" value={value} onChange={(e) => setValue(e.target.value)} placeholder={t("passwordPlaceholder")} />
        <Button type="button" variant="outline" className="shrink-0" onClick={() => setValue(makePassword())}>
          <RefreshCw /> {t("generate")}
        </Button>
      </div>
    </div>
  );
}
