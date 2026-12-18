import "server-only";
import { cache } from "react";
import type { Permission } from "@/config/nav";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/roles";

export interface Access {
  role: string;
  permissions: Permission[];
  /** Limited to the products in their charge (and the orders holding them). */
  ownProductsOnly: boolean;
}

/** The signed-in member's permissions (once per request). An API from before team permissions = owner. */
export const getAccess = cache(async (): Promise<Access> => {
  const token = await requireSession();
  try {
    const me = await api.getMe(token);
    return { role: me.role, permissions: me.permissions, ownProductsOnly: me.ownProductsOnly ?? false };
  } catch {
    return { role: "owner", permissions: [...PERMISSIONS], ownProductsOnly: false };
  }
});

export const can = async (perm: Permission) => (await getAccess()).permissions.includes(perm);
