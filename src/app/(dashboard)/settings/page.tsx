import { ChevronLeft, Globe, LogOut, MessageCircle, Palette, Receipt, ShieldCheck, Store, Truck } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { logout } from "@/app/login/actions";
import { DeleteButton } from "@/components/form/DeleteButton";
import { LanguageToggle } from "@/components/shell/LanguageToggle";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { emailFromToken } from "@/lib/session-info";
import { removeAdminAction } from "./actions";
import { BrandForm } from "./BrandForm";
import { InviteForm } from "./InviteForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("settings") };
}

const SHORTCUTS = [
  { href: "/pages", icon: Store, key: "store" },
  { href: "/shipping", icon: Truck, key: "delivery" },
  { href: "/profit", icon: Receipt, key: "profit" },
  { href: "/pages#whatsapp", icon: MessageCircle, key: "whatsapp" },
] as const;

export default async function SettingsPage() {
  const token = await requireSession();
  const locale = await getLocale();
  const [t, team, brandSettings] = await Promise.all([getTranslations("settings"), api.listAdmins(token), api.getStoreBrand(token)]);
  const theme = (await cookies()).get("theme")?.value === "light" ? "light" : "dark";
  const email = emailFromToken(token);
  const when = (iso: string | null) => (iso ? new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ-u-nu-latn" : "fr-DZ", { dateStyle: "medium" }).format(new Date(iso)) : t("never"));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("brand.title")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">{t("brand.hint")}</p>
          <BrandForm value={brandSettings} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("account")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {email ? <p className="text-sm text-muted-foreground">{t("signedInAs")} <strong className="text-foreground" dir="ltr">{email}</strong></p> : null}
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

      <Card>
        <CardHeader>
          <CardTitle>{t("team")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /> {t("teamHint")}</p>
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {team.map((m) => (
              <li key={m.id} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold" dir="ltr">{m.email}</p>
                  <p className="text-[11px] text-muted-foreground">{t("lastSignIn")}: {when(m.lastSignInAt)}</p>
                </div>
                {m.isYou ? (
                  <Badge variant="info">{t("you")}</Badge>
                ) : (
                  <form action={removeAdminAction.bind(null, m.id)}>
                    <DeleteButton />
                  </form>
                )}
              </li>
            ))}
          </ul>
          <InviteForm />
          <p className="text-[11px] text-muted-foreground">{t("inviteHint")}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("shortcuts")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {SHORTCUTS.map(({ href, icon: Icon, key }) => (
              <li key={key}>
                <Link href={href} className="flex items-center gap-3 py-3 transition hover:text-foreground">
                  <span className="grid size-9 place-items-center rounded-full bg-secondary"><Icon className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{t(`sc.${key}`)}</span>
                    <span className="block text-xs text-muted-foreground">{t(`sc.${key}Hint`)}</span>
                  </span>
                  <ChevronLeft className="size-4 text-muted-foreground ltr:rotate-180" />
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
