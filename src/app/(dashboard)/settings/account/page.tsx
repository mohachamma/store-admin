import { Globe, LogOut, Palette } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { logout } from "@/app/login/actions";
import { LanguageToggle } from "@/components/shell/LanguageToggle";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { emailFromToken } from "@/lib/session-info";
import { PushCard } from "./PushCard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("account") };
}

export default async function AccountPage() {
  const token = await requireSession();
  const t = await getTranslations("settings");
  const theme = (await cookies()).get("theme")?.value === "light" ? "light" : "dark";
  const email = emailFromToken(token);
  const push = await api.getPushInfo(token).catch(() => ({ publicKey: null, devices: 0 }));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("account")}</h1>
        {email ? <p className="mt-1 text-sm text-muted-foreground">{t("signedInAs")} <strong className="text-foreground" dir="ltr">{email}</strong></p> : null}
      </div>
      <Card className="max-w-2xl">
        <CardContent>
          <ul className="divide-y divide-border">
            <li className="flex items-center justify-between gap-3 py-3 first:pt-0">
              <span className="flex items-center gap-2 text-sm font-medium"><Globe className="size-4 text-muted-foreground" /> {t("language")}</span>
              <LanguageToggle className="border border-border" />
            </li>
            <li className="flex items-center justify-between gap-3 py-3">
              <span className="flex items-center gap-2 text-sm font-medium"><Palette className="size-4 text-muted-foreground" /> {t("appearance")}</span>
              <ThemeToggle initial={theme} className="border border-border" />
            </li>
            <li className="flex items-center justify-between gap-3 py-3 last:pb-0">
              <span className="flex items-center gap-2 text-sm font-medium"><LogOut className="size-4 text-muted-foreground" /> {t("logout")}</span>
              <form action={logout}>
                <button type="submit" className="h-9 rounded-full border border-destructive/40 px-5 text-xs font-semibold text-destructive transition hover:bg-destructive/10">{t("logout")}</button>
              </form>
            </li>
          </ul>
        </CardContent>
      </Card>
      <Card className="max-w-2xl">
        <CardContent>
          <PushCard publicKey={push.publicKey} devices={push.devices} />
        </CardContent>
      </Card>
    </div>
  );
}
