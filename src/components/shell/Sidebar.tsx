"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { brand } from "@/config/brand";
import { groupOf, isActive, navFor, type GroupKey, type NavGroup, type NavItem, type Permission } from "@/config/nav";
import { cn } from "@/lib/utils";
import { useNavState } from "./NavState";
import { ThemeToggle, type Theme } from "./ThemeToggle";

interface Props {
  name: string;
  monogram: string;
  /** Signed-in email (shown at the top of the menu). */
  email: string;
  /** The member's permissions: only the screens they may open are shown. */
  perms: Permission[];
  /** Limited to their own products: only the screens open to them. */
  ownOnly?: boolean;
  theme: Theme;
}

/**
 * The side menu. Computer: always on the reading-start side, full (icons + names, groups that fold) or icons only,
 * switched by the top-bar menu button. Phone: the same menu slides in over the page from that button.
 */
export function Sidebar(props: Props) {
  const { drawer, setDrawer, folded } = useNavState();
  const t = useTranslations("nav");
  return (
    <>
      <aside
        className={cn(
          "sticky top-0 hidden h-svh shrink-0 flex-col border-e border-border bg-sidebar backdrop-blur-xl print:hidden lg:flex",
          folded ? "w-[4.5rem]" : "w-64",
        )}
      >
        <NavPanel {...props} compact={folded} />
      </aside>
      <Dialog.Root open={drawer} onOpenChange={setDrawer}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-[fade-in_.2s_ease] lg:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 start-0 z-50 flex w-72 max-w-[85vw] flex-col border-e border-border bg-popover shadow-2xl outline-none data-[state=open]:animate-[drawer-in_.25s_ease] rtl:data-[state=open]:animate-[drawer-in-rtl_.25s_ease] lg:hidden"
          >
            <Dialog.Title className="sr-only">{t("menu")}</Dialog.Title>
            <NavPanel {...props} compact={false} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function NavPanel({ name, monogram, email, perms, ownOnly, theme, compact }: Props & { compact: boolean }) {
  const t = useTranslations("nav");
  const tg = useTranslations("navGroups");
  const pathname = usePathname();
  const groups = navFor(perms, ownOnly);
  const current = groupOf(pathname);
  // Folding groups keep the menu short: the group of the open screen starts unfolded.
  const [openGroups, setOpenGroups] = useState<Partial<Record<GroupKey, boolean>>>({});
  const isOpen = (k: GroupKey) => openGroups[k] ?? k === current;
  const flip = (k: GroupKey) => setOpenGroups((o) => ({ ...o, [k]: !isOpen(k) }));

  const overview = groups.find((g) => g.key === "overview");
  const settings = groups.find((g) => g.key === "settings");
  const middle = groups.filter((g) => g.key !== "overview" && g.key !== "settings");

  const item = ({ key, href, icon: Icon }: NavItem) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={key}
        href={href}
        aria-current={active ? "page" : undefined}
        title={compact ? t(key) : undefined}
        className={cn(
          "flex shrink-0 items-center gap-3 rounded-full transition",
          compact ? "size-11 justify-center self-center" : "h-10 px-3 text-[13px] font-medium",
          active ? "bg-ink text-paper shadow-[0_6px_18px_rgb(244_122_32/0.45)] light:shadow-none" : "text-foreground/70 hover:bg-secondary hover:text-foreground",
        )}
      >
        <Icon className="size-[18px] shrink-0" strokeWidth={1.7} />
        {compact ? <span className="sr-only">{t(key)}</span> : <span className="min-w-0 truncate">{t(key)}</span>}
      </Link>
    );
  };

  const group = (g: NavGroup) => {
    if (compact) {
      return (
        <div key={g.key} className="flex flex-col gap-1.5">
          <span className="mx-auto my-1 h-px w-6 bg-border" aria-hidden />
          {g.items.map(item)}
        </div>
      );
    }
    const open = isOpen(g.key);
    return (
      <div key={g.key} className="flex flex-col gap-0.5">
        <button
          type="button"
          onClick={() => flip(g.key)}
          aria-expanded={open}
          aria-label={open ? t("hideGroup", { group: tg(g.key) }) : t("showGroup", { group: tg(g.key) })}
          className="flex h-9 items-center justify-between rounded-full px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground transition hover:bg-secondary hover:text-foreground"
        >
          {tg(g.key)}
          <ChevronDown className={cn("size-4 transition", open && "rotate-180")} strokeWidth={1.8} />
        </button>
        {open ? g.items.map(item) : null}
      </div>
    );
  };

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col py-4", compact ? "px-2" : "px-3")}>
      <Link href="/" className={cn("flex shrink-0 items-center gap-3 rounded-2xl", compact ? "justify-center" : "px-1 py-1")}>
        <span className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/50 bg-gold-soft font-display text-sm font-semibold tracking-wider text-gold">{monogram}</span>
        {compact ? (
          <span className="sr-only">{name}</span>
        ) : (
          <span className="min-w-0">
            <span className="block truncate font-display text-sm font-semibold tracking-[0.08em]">
              {name} <span className="ms-1 rounded-full border border-gold/60 bg-gold-soft px-1.5 py-0.5 align-middle text-[8px] font-bold tracking-[0.16em] text-gold">{brand.adminTag}</span>
            </span>
            {email ? (
              <span className="block truncate text-[11px] text-muted-foreground" dir="ltr">
                {email}
              </span>
            ) : null}
          </span>
        )}
      </Link>

      <nav aria-label={t("menu")} className="mt-4 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto no-scrollbar">
        {overview?.items.map(item)}
        {middle.map(group)}
        {settings ? group(settings) : null}
      </nav>

      <div className={cn("mt-2 flex shrink-0 flex-col gap-0.5 border-t border-border pt-2", compact && "items-center")}>
        <a
          href={brand.storefrontUrl}
          target="_blank"
          rel="noreferrer"
          title={compact ? t("openStore") : undefined}
          className={cn("flex items-center gap-3 rounded-full text-foreground/70 transition hover:bg-secondary hover:text-foreground", compact ? "size-11 justify-center" : "h-10 px-3 text-[13px] font-medium")}
        >
          <ExternalLink className="size-[18px] shrink-0" strokeWidth={1.7} />
          {compact ? <span className="sr-only">{t("openStore")}</span> : <span>{t("openStore")}</span>}
        </a>
        <ThemeToggle initial={theme} withLabel={!compact} className={compact ? "size-11" : undefined} />
      </div>
    </div>
  );
}
