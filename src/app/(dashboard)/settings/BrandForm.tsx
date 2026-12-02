"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { ImageField } from "@/components/form/ImageField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { StoreBrandSettings } from "@/lib/api/types";
import { saveBrandAction } from "./actions";

/** The store's name and logo, shown on the storefront (header, footer, browser tab). */
export function BrandForm({ value }: { value: StoreBrandSettings }) {
  const t = useTranslations("settings.brand");
  const [state, action, pending] = useActionState(saveBrandAction, {});
  return (
    <form action={action} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="brand-name">{t("name")}</Label>
        <Input id="brand-name" name="name" defaultValue={value.name} maxLength={40} required />
        <p className="text-xs text-muted-foreground">{t("nameHint")}</p>
      </div>
      <ImageField name="logo" label={t("logo")} currentUrl={value.logoUrl} contain maxSize={600} />
      <p className="text-xs text-muted-foreground">{t("logoHint")}</p>
      <ImageField name="icon" label={t("icon")} currentUrl={value.iconUrl} contain maxSize={512} />
      <p className="text-xs text-muted-foreground">{t("iconHint")}</p>
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-emerald-400 light:text-emerald-700">{t("saved")}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : null} {t("save")}</Button>
    </form>
  );
}
