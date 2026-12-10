import {
  Award,
  BadgePercent,
  BellRing,
  Crosshair,
  FileText,
  FolderTree,
  Images,
  Layers,
  LayoutGrid,
  Megaphone,
  MessageCircle,
  Package,
  Palette,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Shirt,
  Star,
  Store,
  TicketPercent,
  Truck,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type GroupKey = "overview" | "sales" | "catalog" | "storefront" | "marketing" | "settings";

export type NavKey =
  | "overview"
  | "orders" | "storeSales" | "stockAlerts" | "customers" | "discounts"
  | "products" | "catalog" | "sizeGuides" | "reviews" | "brands"
  | "home" | "audiences" | "offers" | "pages"
  | "ads" | "tracking" | "profit"
  | "identity" | "store" | "shipping" | "whatsapp" | "team" | "account";

export interface NavItem {
  key: NavKey;
  href: string;
  icon: LucideIcon;
  /** Shown in the mobile bottom bar (the rest live under "More"). */
  primary?: boolean;
}

export interface NavGroup {
  key: GroupKey;
  items: NavItem[];
}

/** The dashboard's structure: six groups, each with its own screens. Add a screen to a group; never to the top level. */
export const navGroups: NavGroup[] = [
  { key: "overview", items: [{ key: "overview", href: "/", icon: LayoutGrid, primary: true }] },
  {
    key: "sales",
    items: [
      { key: "orders", href: "/orders", icon: Package, primary: true },
      { key: "storeSales", href: "/store-sales", icon: ShoppingBag },
      { key: "stockAlerts", href: "/stock-alerts", icon: BellRing },
      { key: "customers", href: "/customers", icon: Users },
      { key: "discounts", href: "/discounts", icon: TicketPercent },
    ],
  },
  {
    key: "catalog",
    items: [
      { key: "products", href: "/products", icon: Shirt, primary: true },
      { key: "catalog", href: "/catalog", icon: FolderTree },
      { key: "sizeGuides", href: "/size-guides", icon: Ruler },
      { key: "reviews", href: "/reviews", icon: Star },
      { key: "brands", href: "/brands", icon: Award },
    ],
  },
  {
    key: "storefront",
    items: [
      { key: "home", href: "/storefront/home", icon: Images },
      { key: "audiences", href: "/storefront/audiences", icon: Layers },
      { key: "offers", href: "/storefront/offers", icon: BadgePercent },
      { key: "pages", href: "/storefront/pages", icon: FileText },
    ],
  },
  {
    key: "marketing",
    items: [
      { key: "ads", href: "/ads", icon: Megaphone },
      { key: "tracking", href: "/tracking", icon: Crosshair },
      { key: "profit", href: "/profit", icon: Wallet },
    ],
  },
  {
    key: "settings",
    items: [
      { key: "identity", href: "/settings/identity", icon: Palette },
      { key: "store", href: "/settings/store", icon: Store },
      { key: "shipping", href: "/settings/shipping", icon: Truck },
      { key: "whatsapp", href: "/settings/whatsapp", icon: MessageCircle },
      { key: "team", href: "/settings/team", icon: ShieldCheck },
      { key: "account", href: "/settings/account", icon: UserRound },
    ],
  },
];

export const navItems: NavItem[] = navGroups.flatMap((g) => g.items);

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

/** The group a path belongs to (for the "More" sheet and the page header). */
export const groupOf = (pathname: string): GroupKey | null => navGroups.find((g) => g.items.some((i) => isActive(pathname, i.href)))?.key ?? null;
