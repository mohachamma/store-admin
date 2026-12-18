import { Lock } from "lucide-react";
import { cookies, headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { NavStateProvider } from "@/components/shell/NavState";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";
import { navFor, navItemOf } from "@/config/nav";
import { getAccess } from "@/lib/access";
import { requireSession } from "@/lib/auth";
import { emailFromToken } from "@/lib/session-info";
import { getPublicBrand, monogramOf } from "@/lib/brand";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const token = await requireSession();
  const [store, access, h, jar] = await Promise.all([getPublicBrand(), getAccess(), headers(), cookies()]);
  const email = emailFromToken(token);
  const theme = jar.get("theme")?.value === "light" ? "light" : "dark";
  const groups = navFor(access.permissions, access.ownProductsOnly);
  // Screens this member may not open are left out of the menus and refused here (the API refuses them too).
  const pathname = h.get("x-pathname") ?? "/";
  const item = navItemOf(pathname);
  const blocked = Boolean((item?.perm && !access.permissions.includes(item.perm)) || (access.ownProductsOnly && item && !item.own));
  if (blocked && pathname === "/") redirect(groups.flatMap((g) => g.items)[0]?.href ?? "/settings/account");
  const t = blocked ? await getTranslations("access") : null;
  return (
    <NavStateProvider>
      <div className="flex min-h-svh bg-background">
        <Sidebar name={store.name} monogram={monogramOf(store.name)} email={email} perms={access.permissions} ownOnly={access.ownProductsOnly} theme={theme} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar email={email} />
          <main className="flex-1 px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-5 lg:px-8 lg:pb-10 lg:pt-8">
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
      </div>
    </NavStateProvider>
  );
}
