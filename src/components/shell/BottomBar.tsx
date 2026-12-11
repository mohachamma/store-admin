"use client";

import { Ellipsis, ExternalLink, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { logout } from "@/app/login/actions";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { brand } from "@/config/brand";
import { isActive, navFor, type Permission } from "@/config/nav";
import { cn } from "@/lib/utils";
import { LanguageToggle } from "./LanguageToggle";

/** Mobile bottom bar: the 3 most used sections + "More" sheet with everything else. */
export function BottomBar({ perms }: { /** The member's permissions: only the screens they may open are shown. */ perms: Permission[] }) {
  const allowed = navFor(perms);
  const t = useTranslations("nav");
  const tg = useTranslations("navGroups");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const navItems = allowed.flatMap((g) => g.items);
  const primary = navItems.filter((i) => i.primary);
  const secondary = navItems.filter((i) => !i.primary);
  const groups = allowed.map((g) => ({ key: g.key, items: g.items.filter((i) => !i.primary) })).filter((g) => g.items.length > 0);
  const moreActive = secondary.some((i) => isActive(pathname, i.href));

  const cell = "flex flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium transition";

  return (
    <nav
      aria-label={t("menu")}
      className="fixed inset-x-0 bottom-0 z-40 print:hidden mx-3 mb-3 rounded-full border border-border bg-[#1c1714]/80 light:bg-white/90 pb-0 shadow-[0_10px_36px_rgb(0_0_0/0.5)] backdrop-blur-xl lg:hidden"
    >
      <div className="flex h-16 items-stretch px-2">
        {primary.map(({ key, href, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link key={key} href={href} aria-current={active ? "page" : undefined} className={cn(cell, active ? "text-foreground" : "text-muted-foreground")}>
              <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-ink text-paper shadow-[0_6px_18px_rgb(244_122_32/0.45)] light:shadow-none")}>
                <Icon className="size-[18px]" strokeWidth={1.8} />
              </span>
              {t(key)}
            </Link>
          );
        })}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className={cn(cell, moreActive ? "text-foreground" : "text-muted-foreground")}>
            <span className={cn("grid h-7 w-12 place-items-center rounded-full", moreActive && "bg-ink text-paper")}>
              <Ellipsis className="size-[18px]" strokeWidth={1.8} />
            </span>
            {t("more")}
          </SheetTrigger>
          <SheetContent closeLabel={tc("close")}>
            <SheetTitle>{t("more")}</SheetTitle>
            <div className="max-h-[60svh] space-y-4 overflow-y-auto pb-2">
              {groups.map((g) => (
                <div key={g.key} className="space-y-2">
                  <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{tg(g.key)}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {g.items.map(({ key, href, icon: Icon }) => (
                      <Link
                        key={key}
                        href={href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-center text-[11px] font-medium leading-tight transition",
                          isActive(pathname, href) ? "bg-ink text-paper" : "bg-secondary hover:bg-secondary/70",
                        )}
                      >
                        <Icon className="size-5" strokeWidth={1.8} />
                        {t(key)}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
              <LanguageToggle />
              <a href={brand.storefrontUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ExternalLink className="size-4" /> {t("openStore")}
              </a>
              <form action={logout}>
                <button type="submit" className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                  <LogOut className="size-4 rtl:-scale-x-100" /> {t("logout")}
                </button>
              </form>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
