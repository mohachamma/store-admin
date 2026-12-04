"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { isActive, navGroups } from "@/config/nav";
import { cn } from "@/lib/utils";

/** The storefront's screens as tabs: home page, women & men, offers, pages. */
export function StorefrontTabs() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const items = navGroups.find((g) => g.key === "storefront")!.items;
  return (
    <nav aria-label={t("storefrontTabs")} className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      {items.map(({ key, href }) => (
        <Link
          key={key}
          href={href}
          aria-current={isActive(pathname, href) ? "page" : undefined}
          className={cn(
            "shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium transition",
            isActive(pathname, href) ? "border-transparent bg-ink text-paper" : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          {t(key)}
        </Link>
      ))}
    </nav>
  );
}
