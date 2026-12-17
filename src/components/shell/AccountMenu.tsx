"use client";

import { Languages, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { DropdownMenu } from "radix-ui";
import { logout } from "@/app/login/actions";
import { setLocale } from "@/i18n/actions";

/** Top-bar round button with the signed-in email: my account, language (phones hide it from the bar), log out. */
export function AccountMenu({ email }: { email: string }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const next = locale === "ar" ? "fr" : "ar";
  const initial = email.trim().charAt(0).toUpperCase();
  const row = "flex h-10 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-sm outline-none transition data-[highlighted]:bg-secondary";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={t("account")}
        className="grid size-10 place-items-center rounded-full border border-gold/50 bg-gold-soft font-display text-sm font-semibold text-gold outline-none transition hover:brightness-110"
      >
        {initial || <UserRound className="size-5" strokeWidth={1.8} />}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-64 rounded-2xl border border-border bg-popover p-1.5 shadow-2xl data-[state=open]:animate-[fade-in_.15s_ease]"
        >
          {email ? (
            <>
            <div className="px-3 py-2">
              <p className="text-[11px] text-muted-foreground">{t("signedIn")}</p>
              <p className="truncate text-sm font-semibold" dir="ltr">
                {email}
              </p>
            </div>
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            </>
          ) : null}
          <DropdownMenu.Item asChild className={row}>
            <Link href="/settings/account">
              <UserRound className="size-4" strokeWidth={1.8} /> {t("account")}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item className={`${row} sm:hidden`} onSelect={() => void setLocale(next).then(() => router.refresh())}>
            <Languages className="size-4" strokeWidth={1.8} /> {next === "ar" ? "العربية" : "Français"}
          </DropdownMenu.Item>
          <DropdownMenu.Item className={`${row} text-destructive`} onSelect={() => void logout()}>
            <LogOut className="size-4 rtl:-scale-x-100" strokeWidth={1.8} /> {t("logout")}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
