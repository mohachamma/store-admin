"use client";

import { ChevronsLeft, ChevronsRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { isActive, navFor, type Permission } from "@/config/nav";
import { cn } from "@/lib/utils";

const KEY = "admin.sidebar";

/**
 * Desktop sidebar (hidden on mobile, where BottomBar takes over): the six groups with their screens.
 * Open by default; the owner can fold it to icons, and the choice is remembered in this browser.
 */
export function Sidebar({ name, monogram, perms }: { name: string; monogram: string; /** The member's permissions: only the screens they may open are shown. */ perms: Permission[] }) {
  const groups = navFor(perms);
  const t = useTranslations("nav");
  const tg = useTranslations("navGroups");
  const pathname = usePathname();
  const [open, setOpen] = useState(true);

  useEffect(() => {
    try {
      // Read after mount so server and client render the same first paint.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem(KEY) === "folded") setOpen(false);
    } catch {
      /* private window: stays open */
    }
  }, []);
  const toggle = () =>
    setOpen((o) => {
      try {
        localStorage.setItem(KEY, o ? "folded" : "open");
      } catch {
        /* not remembered */
      }
      return !o;
    });

  return (
    <aside
      className={cn(
        "sticky top-4 m-4 me-0 hidden h-[calc(100svh-2rem)] shrink-0 flex-col overflow-y-auto border border-border bg-sidebar py-4 shadow-[var(--shadow-card)] backdrop-blur-xl no-scrollbar print:hidden lg:flex",
        open ? "w-60 rounded-[2rem] px-3" : "w-[4.5rem] items-center rounded-full px-2",
      )}
    >
      <Link href="/" aria-label={`${name} ${brand.adminTag}`} className={cn("flex shrink-0 items-center gap-3", open ? "px-1" : "")}>
        <span className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/50 bg-gold-soft font-display text-sm font-semibold tracking-wider text-gold">{monogram}</span>
        {open ? <span className="min-w-0 truncate font-display text-sm font-semibold tracking-[0.12em]">{name}</span> : null}
      </Link>

      <nav aria-label={t("menu")} className={cn("mt-5 flex flex-1 flex-col", open ? "gap-4" : "items-center gap-3")}>
        {groups.map((g) => (
          <div key={g.key} className={cn("flex flex-col", open ? "gap-1" : "items-center gap-2")}>
            {open ? <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{tg(g.key)}</p> : <span className="h-px w-6 bg-border" aria-hidden />}
            {g.items.map(({ key, href, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <Link
                  key={key}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  title={t(key)}
                  className={cn(
                    "flex items-center gap-3 rounded-full transition",
                    open ? "h-10 px-3 text-[13px] font-medium" : "size-11 justify-center",
                    active ? "bg-ink text-paper shadow-[0_6px_18px_rgb(244_122_32/0.45)] light:shadow-none" : "text-foreground/70 hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <Icon className="size-[18px] shrink-0" strokeWidth={1.7} />
                  {open ? <span className="min-w-0 truncate">{t(key)}</span> : <span className="sr-only">{t(key)}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className={cn("mt-3 flex gap-1", open ? "items-center justify-between px-1" : "flex-col items-center")}>
        <a href={brand.storefrontUrl} target="_blank" rel="noreferrer" title={t("openStore")} className="flex h-10 items-center gap-2 rounded-full px-3 text-xs text-muted-foreground transition hover:bg-secondary hover:text-foreground">
          <ExternalLink className="size-[18px]" strokeWidth={1.7} />
          {open ? <span>{t("openStore")}</span> : <span className="sr-only">{t("openStore")}</span>}
        </a>
        <button type="button" onClick={toggle} title={open ? t("fold") : t("unfold")} className="grid size-10 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground">
          {open ? <ChevronsRight className="size-[18px] rtl:rotate-180" strokeWidth={1.7} /> : <ChevronsLeft className="size-[18px] rtl:rotate-180" strokeWidth={1.7} />}
          <span className="sr-only">{open ? t("fold") : t("unfold")}</span>
        </button>
      </div>
    </aside>
  );
}
