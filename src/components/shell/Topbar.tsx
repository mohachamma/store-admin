import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { usingMock } from "@/lib/api";
import { AccountMenu } from "./AccountMenu";
import { AdminLogo } from "./AdminLogo";
import { LanguageToggle } from "./LanguageToggle";
import { MenuButton } from "./NavState";
import { NotificationBell } from "./NotificationBell";

/** Menu button and store name on the reading-start side; language, alerts and my account on the other. */
export async function Topbar({ email }: { email: string }) {
  const tc = await getTranslations("common");
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur print:hidden">
      <div className="flex h-14 items-center justify-between gap-3 px-3 lg:h-16 lg:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <MenuButton />
          <AdminLogo className="min-w-0" />
          {usingMock ? <Badge variant="warning" className="hidden lg:inline-flex">{tc("mockMode")}</Badge> : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <LanguageToggle className="hidden sm:flex" />
          <NotificationBell />
          <AccountMenu email={email} />
        </div>
      </div>
    </header>
  );
}
