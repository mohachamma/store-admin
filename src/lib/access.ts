import "server-only";
import { cache } from "react";
import type { Permission } from "@/config/nav";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/roles";

/** The signed-in member's permissions (once per request). An API from before team permissions = owner. */
export const getAccess = cache(async (): Promise<{ role: string; permissions: Permission[] }> => {
  const token = await requireSession();
  try {
    return await api.getMe(token);
  } catch {
    return { role: "owner", permissions: [...PERMISSIONS] };
  }
});

export const can = async (perm: Permission) => (await getAccess()).permissions.includes(perm);
