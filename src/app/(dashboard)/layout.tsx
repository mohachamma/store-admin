import { Lock } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { BottomBar } from "@/components/shell/BottomBar";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";
import { navFor, navItemOf } from "@/config/nav";
import { getAccess } from "@/lib/access";
import { requireSession } from "@/lib/auth";
import { getPublicBrand, monogramOf } from "@/lib/brand";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await requireSession();
  const [store, access, h] = await Promise.all([getPublicBrand(), getAccess(), headers()]);
  const groups = navFor(access.permissions);
  // Screens this member may not open are left out of the menus and refused here (the API refuses them too).
  const pathname = h.get("x-pathname") ?? "/";
  const item = navItemOf(pathname);
  const blocked = Boolean(item?.perm && !access.permissions.includes(item.perm));
  if (blocked && pathname === "/") redirect(groups.flatMap((g) => g.items)[0]?.href ?? "/settings/account");
  const t = blocked ? await getTranslations("access") : null;
  return (
    <div className="flex min-h-svh bg-background">
      <Sidebar name={store.name} monogram={monogramOf(store.name)} perms={access.permissions} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-4 pb-[calc(var(--bottombar-h)+env(safe-area-inset-bottom)+1.5rem)] pt-5 lg:px-8 lg:pb-10 lg:pt-8">
          <div className="mx-auto max-w-6xl">
            {t ? (
              <div className="mx-auto mt-10 max-w-md space-y-3 rounded-[var(--radius-card)] border border-border bg-card p-8 text-center shadow-[var(--shadow-card)] backdrop-blur-xl">
                <Lock className="mx-auto size-8 text-gold" strokeWidth={1.6} />
                <h1 className="font-display text-xl font-medium">{t("title")}</h1>
                <p className="text-sm text-muted-foreground">{t("text")}</p>
                <Link href="/settings/account" className="inline-block text-sm font-semibold text-gold underline-offset-4 hover:underline">{t("account")}</Link>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>
      <BottomBar perms={access.permissions} />
    </div>
  );
}
