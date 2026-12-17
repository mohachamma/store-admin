"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

const KEY = "admin.sidebar";
const WIDE = "(min-width: 1024px)";

interface NavStateValue {
  /** Phone: the side menu is open over the page. */
  drawer: boolean;
  setDrawer: (open: boolean) => void;
  /** Computer: the side menu shows icons only. */
  folded: boolean;
  toggleFolded: () => void;
}

const NavState = createContext<NavStateValue | null>(null);

export const useNavState = (): NavStateValue => {
  const v = useContext(NavState);
  if (!v) throw new Error("useNavState outside NavStateProvider");
  return v;
};

/** Holds the menu's state: the menu button in the top bar and the side menu share it. */
export function NavStateProvider({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const [folded, setFolded] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    try {
      // Read after mount so server and client render the same first paint.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem(KEY) === "folded") setFolded(true);
    } catch {
      /* private window: stays open */
    }
  }, []);

  // Opening another screen closes the phone menu.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setDrawer(false), [pathname]);

  const toggleFolded = useCallback(
    () =>
      setFolded((f) => {
        try {
          localStorage.setItem(KEY, f ? "open" : "folded");
        } catch {
          /* not remembered */
        }
        return !f;
      }),
    [],
  );

  const value = useMemo(() => ({ drawer, setDrawer, folded, toggleFolded }), [drawer, folded, toggleFolded]);
  return <NavState.Provider value={value}>{children}</NavState.Provider>;
}

/** Top-bar button: opens the side menu on a phone, folds / unfolds it on a computer. */
export function MenuButton() {
  const t = useTranslations("nav");
  const { drawer, setDrawer, folded, toggleFolded } = useNavState();
  return (
    <button
      type="button"
      onClick={() => (window.matchMedia(WIDE).matches ? toggleFolded() : setDrawer(!drawer))}
      aria-label={t("menu")}
      title={folded ? t("unfold") : t("menu")}
      className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card transition hover:bg-secondary print:hidden"
    >
      <Menu className="size-5" strokeWidth={1.8} />
    </button>
  );
}
