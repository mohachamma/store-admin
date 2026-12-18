import {
  Award,
  BarChart3,
  BadgePercent,
  BellRing,
  ClipboardCheck,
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
  ScanBarcode,
  ShieldCheck,
  ShoppingBag,
  Shirt,
  Star,
  Store,
  Tags,
  TicketPercent,
  Timer,
  Languages,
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
  | "products" | "receive" | "stocktake" | "labels" | "catalog" | "sizeGuides" | "reviews" | "brands"
  | "home" | "audiences" | "offers" | "pages"
  | "analytics" | "ads" | "tracking" | "profit"
  | "identity" | "store" | "shipping" | "orderSettings" | "translations" | "whatsapp" | "team" | "account";

/** The API's permission switches (team roles). */
export type Permission = "orders" | "customers" | "catalog" | "content" | "marketing" | "analytics" | "finance" | "delete" | "settings" | "team";

export interface NavItem {
  key: NavKey;
  href: string;
  icon: LucideIcon;
  /** Needed to open this screen (none = everyone, e.g. my account). */
  perm?: Permission;
  /** Shown in the mobile bottom bar (the rest live under "More"). */
  primary?: boolean;
  /** Open to members limited to their own products (the API refuses everything else to them). */
  own?: boolean;
}

export interface NavGroup {
  key: GroupKey;
  items: NavItem[];
}

/** The dashboard's structure: six groups, each with its own screens. Add a screen to a group; never to the top level. */
export const navGroups: NavGroup[] = [
  { key: "overview", items: [{ own: true, key: "overview", perm: "orders", href: "/", icon: LayoutGrid, primary: true }] },
  {
    key: "sales",
    items: [
      { own: true, key: "orders", perm: "orders", href: "/orders", icon: Package, primary: true },
      { key: "storeSales", perm: "orders", href: "/store-sales", icon: ShoppingBag },
      { key: "stockAlerts", perm: "orders", href: "/stock-alerts", icon: BellRing },
      { key: "customers", perm: "customers", href: "/customers", icon: Users },
      { key: "discounts", perm: "marketing", href: "/discounts", icon: TicketPercent },
    ],
  },
  {
    key: "catalog",
    items: [
      { own: true, key: "products", perm: "catalog", href: "/products", icon: Shirt, primary: true },
      { own: true, key: "receive", perm: "catalog", href: "/products/receive", icon: ScanBarcode },
      { own: true, key: "stocktake", perm: "catalog", href: "/products/stocktake", icon: ClipboardCheck },
      { own: true, key: "labels", perm: "catalog", href: "/products/labels", icon: Tags },
      { key: "catalog", perm: "catalog", href: "/catalog", icon: FolderTree },
      { key: "sizeGuides", perm: "catalog", href: "/size-guides", icon: Ruler },
      { key: "reviews", perm: "catalog", href: "/reviews", icon: Star },
      { key: "brands", perm: "catalog", href: "/brands", icon: Award },
    ],
  },
  {
    key: "storefront",
    items: [
      { key: "home", perm: "content", href: "/storefront/home", icon: Images },
      { key: "audiences", perm: "content", href: "/storefront/audiences", icon: Layers },
      { key: "offers", perm: "content", href: "/storefront/offers", icon: BadgePercent },
      { key: "pages", perm: "content", href: "/storefront/pages", icon: FileText },
    ],
  },
  {
    key: "marketing",
    items: [
      { key: "analytics", perm: "analytics", href: "/analytics", icon: BarChart3 },
      { key: "ads", perm: "finance", href: "/ads", icon: Megaphone },
      { key: "tracking", perm: "settings", href: "/tracking", icon: Crosshair },
      { key: "profit", perm: "finance", href: "/profit", icon: Wallet },
    ],
  },
  {
    key: "settings",
    items: [
      { key: "identity", perm: "settings", href: "/settings/identity", icon: Palette },
      { key: "store", perm: "settings", href: "/settings/store", icon: Store },
      { key: "shipping", perm: "settings", href: "/settings/shipping", icon: Truck },
      { key: "orderSettings", perm: "settings", href: "/settings/orders", icon: Timer },
      { own: true, key: "translations", perm: "catalog", href: "/settings/translations", icon: Languages },
      { key: "whatsapp", perm: "settings", href: "/settings/whatsapp", icon: MessageCircle },
      { key: "team", perm: "team", href: "/settings/team", icon: ShieldCheck },
      { own: true, key: "account", href: "/settings/account", icon: UserRound },
    ],
  },
];

export const navItems: NavItem[] = navGroups.flatMap((g) => g.items);

const matches = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

/** True for the menu item of this path: the most specific one (/products/receive lights "Receive", not "Products"). */
export const isActive = (pathname: string, href: string) =>
  matches(pathname, href) && !navItems.some((i) => i.href !== href && i.href.length > href.length && i.href.startsWith(href) && matches(pathname, i.href));

/** The group a path belongs to (for the "More" sheet and the page header). */
export const groupOf = (pathname: string): GroupKey | null => navGroups.find((g) => g.items.some((i) => isActive(pathname, i.href)))?.key ?? null;

/** The screens a team member may open, group by group (empty groups left out). */
export const navFor = (perms: readonly Permission[], ownProductsOnly = false): NavGroup[] =>
  navGroups.map((g) => ({ ...g, items: g.items.filter((i) => (!i.perm || perms.includes(i.perm)) && (!ownProductsOnly || i.own)) })).filter((g) => g.items.length > 0);

/** The screen a path belongs to (the longest matching address), for the access check of the layout. */
export const navItemOf = (pathname: string): NavItem | null =>
  navItems.filter((i) => matches(pathname, i.href)).sort((a, b) => b.href.length - a.href.length)[0] ?? null;
