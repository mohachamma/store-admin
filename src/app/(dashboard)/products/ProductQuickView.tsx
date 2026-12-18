"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

/**
 * The tapped product in a window in the middle of the screen: its details and quick actions
 * (who it is for, publish / hide, edit, labels). Closing it goes back to the list without scrolling.
 */
export function ProductQuickView({ name, image, subtitle, closeHref, children }: { name: string; image: string | null; subtitle: string | null; closeHref: string; children: ReactNode }) {
  const tc = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const close = () => {
    setOpen(false);
    router.push(closeHref, { scroll: false });
  };
  return (
    <Sheet open={open} onOpenChange={(v) => (v ? setOpen(true) : close())}>
      <SheetContent closeLabel={tc("close")}>
        <div className="flex items-center gap-3 pe-10">
          <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary">
            {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnail */}
            {image ? <img src={image} alt="" className="size-full object-contain p-1" /> : null}
          </span>
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-base" dir="auto">{name}</SheetTitle>
            {subtitle ? <p className="truncate text-xs text-muted-foreground">{subtitle}</p> : null}
          </div>
        </div>
        <SheetDescription className="sr-only">{name}</SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  );
}
