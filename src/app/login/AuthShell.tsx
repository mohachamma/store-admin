import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { AdminLogo } from "@/components/shell/AdminLogo";
import { LanguageToggle } from "@/components/shell/LanguageToggle";
import { ThemeToggle } from "@/components/shell/ThemeToggle";

/** Simple page frame for the password pages (logo, theme and language, centered card). */
export async function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const theme = (await cookies()).get("theme")?.value === "light" ? "light" : "dark";
  return (
    <div className="flex min-h-svh flex-col px-6 py-6">
      <div className="flex items-center justify-between">
        <AdminLogo />
        <div className="flex items-center gap-1">
          <ThemeToggle initial={theme} />
          <LanguageToggle />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
        <h1 className="font-display text-3xl font-medium">{title}</h1>
        {subtitle ? <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p> : null}
        {children}
      </div>
    </div>
  );
}
