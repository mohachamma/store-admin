import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { DeleteButton } from "@/components/form/DeleteButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { removeAdminAction } from "../actions";
import { InviteForm } from "../InviteForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("team") };
}

export default async function TeamPage() {
  const token = await requireSession();
  const locale = await getLocale();
  const [t, team] = await Promise.all([getTranslations("settings"), api.listAdmins(token)]);
  const when = (iso: string | null) => (iso ? new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ-u-nu-latn" : "fr-DZ", { dateStyle: "medium" }).format(new Date(iso)) : t("never"));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("team")}</h1>
        <p className="mt-1 flex max-w-2xl items-start gap-2 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /> {t("teamHint")}</p>
      </div>
      <Card className="max-w-2xl">
        <CardContent className="space-y-4">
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
    </div>
  );
}
