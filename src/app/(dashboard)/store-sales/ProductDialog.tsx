"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type ComponentProps } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { SaleForm } from "./SaleForm";

/**
 * The tapped (or scanned) product in a window in the middle of the screen: color + size, quantity, price, time.
 * Closing it (or saving the sale) goes back to the list underneath, without scrolling to the top.
 */
export function ProductDialog({ name, image, closeHref, form }: { name: string; image: string | null; closeHref: string; form: Omit<ComponentProps<typeof SaleForm>, "onRecorded"> }) {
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
          <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary">
            {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnail */}
            {image ? <img src={image} alt="" className="size-full object-contain p-1" /> : null}
          </span>
          <SheetTitle className="min-w-0 flex-1 text-base">{name}</SheetTitle>
        </div>
        <SheetDescription className="sr-only">{name}</SheetDescription>
        <SaleForm {...form} onRecorded={close} />
      </SheetContent>
    </Sheet>
  );
}
