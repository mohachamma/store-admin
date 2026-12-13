import type { Permission } from "@/config/nav";

export type Role = "owner" | "orders" | "catalog" | "marketing" | "custom";

/** Same switches and ready-made roles as the API (store-api `src/lib/permissions.ts`): the API stays the judge. */
export const PERMISSIONS: Permission[] = ["orders", "customers", "catalog", "content", "marketing", "analytics", "finance", "delete", "settings", "team"];
export const PRESETS: Record<Exclude<Role, "custom">, Permission[]> = {
  owner: [...PERMISSIONS],
  orders: ["orders", "customers"],
  catalog: ["catalog", "content"],
  marketing: ["content", "marketing", "analytics"],
};
export const ROLES: Role[] = ["owner", "orders", "catalog", "marketing", "custom"];

/** A list of switches → the ready-made role it equals, else "custom". */
export function roleOf(perms: readonly Permission[]): Role {
  const set = new Set(perms);
  return (Object.keys(PRESETS) as (keyof typeof PRESETS)[]).find((r) => PRESETS[r].length === set.size && PRESETS[r].every((p) => set.has(p))) ?? "custom";
}
