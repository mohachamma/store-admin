"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Permission } from "@/config/nav";
import { PERMISSIONS, PRESETS, ROLES, roleOf, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

/**
 * Ready-made role + one switch per part of the dashboard. Picking a role ticks its parts; changing a tick
 * turns the role into the one it now equals (or "custom"). Sends `role` and `permissions` with the form.
 */
export function AccessPicker({ initialRole = "orders", initialPermissions, initialOwnOnly = false }: { initialRole?: Role; initialPermissions?: Permission[]; initialOwnOnly?: boolean }) {
  const t = useTranslations("team");
  const [perms, setPerms] = useState<Permission[]>(initialPermissions ?? (initialRole === "custom" ? [] : PRESETS[initialRole]));
  const role = roleOf(perms);
  const [ownOnly, setOwnOnly] = useState(initialOwnOnly);
  const pickRole = (r: Role) => r !== "custom" && setPerms([...PRESETS[r]]);
  const toggle = (p: Permission) => setPerms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : PERMISSIONS.filter((x) => x === p || cur.includes(x))));
  return (
    <div className="space-y-3">
      <input type="hidden" name="role" value={role} />
      {perms.map((p) => <input key={p} type="hidden" name="permissions" value={p} />)}
      <input type="hidden" name="ownProductsOnly" value={ownOnly && role !== "owner" ? "1" : "0"} />
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold">{t("role")}</legend>
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => pickRole(r)}
              aria-pressed={role === r}
              disabled={r === "custom"}
              className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition", role === r ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-foreground/40", r === "custom" && role !== r && "opacity-50")}
            >
              {t(`roles.${r}`)}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">{t(`roleHints.${role}`)}</p>
      </fieldset>
      <fieldset className="space-y-1">
        <legend className="mb-1 text-xs font-semibold">{t("parts")}</legend>
        {PERMISSIONS.map((p) => (
          <label key={p} className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-1.5 hover:bg-secondary">
            <input type="checkbox" checked={perms.includes(p)} onChange={() => toggle(p)} className="mt-0.5 size-4 accent-ink" />
            <span className="min-w-0">
              <span className="block text-sm">{t(`perms.${p}`)}</span>
              <span className="block text-[11px] text-muted-foreground">{t(`permHints.${p}`)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {role !== "owner" && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border px-3 py-2.5 hover:bg-secondary">
          <input type="checkbox" checked={ownOnly} onChange={(e) => setOwnOnly(e.target.checked)} className="mt-0.5 size-4 accent-ink" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{t("ownOnly")}</span>
            <span className="block text-[11px] text-muted-foreground">{t("ownOnlyHint")}</span>
          </span>
        </label>
      )}
    </div>
  );
}
