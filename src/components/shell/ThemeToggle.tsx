"use client";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type Theme = "dark" | "light";

/**
 * Switches between the dark glass look and the light (black & white) look; the choice is kept in a cookie.
 * `withLabel` draws a menu row (icon + "Light mode" / "Dark mode") instead of a round icon button.
 */
export function ThemeToggle({ initial, className, withLabel = false }: { initial: Theme; className?: string; withLabel?: boolean }) {
  const t = useTranslations("nav");
  const [theme, setTheme] = useState<Theme>(initial);
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? t("themeLight") : t("themeDark");

  function toggle() {
    document.documentElement.dataset.theme = next;
    document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`;
    setTheme(next);
  }

  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={label}
      className={cn(
        withLabel ? "flex h-10 w-full items-center gap-3 rounded-full px-3 text-[13px] font-medium text-foreground/70 transition hover:bg-secondary hover:text-foreground" : "relative grid size-10 place-items-center rounded-full transition hover:bg-secondary",
        className,
      )}
    >
      <Icon className={withLabel ? "size-[18px] shrink-0" : "size-5"} strokeWidth={withLabel ? 1.7 : 1.8} />
      {withLabel ? <span className="min-w-0 truncate">{label}</span> : null}
    </button>
  );
}
