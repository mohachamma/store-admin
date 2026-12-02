"use client";

import { Check, Loader2, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { AdminDelivery } from "@/lib/api/types";
import { Input } from "@/components/ui/input";
import { saveTrackingUrlsAction, setCustomCompaniesAction, setDeliveryAction } from "./delivery-actions";

export function DeliveryCompanyForm({ delivery }: { delivery: AdminDelivery }) {
  const t = useTranslations("delivery");
  const [custom, setCustom] = useState<string[]>(() => delivery.customCompanies.map((c) => c.name));
  const [newName, setNewName] = useState("");
  const [customState, setCustomState] = useState<"idle" | "saved" | "duplicate" | "error">("idle");
  const [customPending, startCustom] = useTransition();
  const companies = [...delivery.providers.map((p) => ({ id: p.id, name: p.id === "manual" ? t("manualLink") : p.name })), ...custom.map((n) => ({ id: n.trim().toLowerCase(), name: n }))];
  const [urls, setUrls] = useState<Record<string, string>>(() => Object.fromEntries([...delivery.providers.map((p) => p.id), ...delivery.customCompanies.map((c) => c.id)].map((id) => [id, delivery.trackingUrls[id] ?? ""])));
  const [urlState, setUrlState] = useState<"idle" | "saved" | "invalid" | "error">("idle");
  const [urlPending, startUrl] = useTransition();
  const [value, setValue] = useState(delivery.provider);
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setState((await setDeliveryAction(value)) ? "saved" : "error"));
      }}
    >
      <ul className="space-y-2">
        {delivery.providers.map((p) => (
          <li key={p.id}>
            <label className={`flex items-center gap-3 rounded-xl border border-border p-3 text-sm ${p.configured ? "cursor-pointer has-[:checked]:border-ink" : "opacity-60"}`}>
              <input type="radio" name="provider" value={p.id} checked={value === p.id} disabled={!p.configured} onChange={() => { setValue(p.id); setState("idle"); }} className="size-4 accent-ink" />
              <span className="flex-1 font-medium">{p.id === "manual" ? t("manual") : p.name}</span>
              {!p.configured ? <span className="text-[11px] text-muted-foreground">{t("noKeys")}</span> : null}
            </label>
          </li>
        ))}
      </ul>
      <Button type="submit" disabled={pending || value === delivery.provider}>
        {pending ? <Loader2 className="animate-spin" /> : state === "saved" ? <Check /> : null}
        {state === "saved" ? t("saved") : t("save")}
      </Button>
      {state === "error" ? <p role="alert" className="text-sm text-destructive">{t("error")}</p> : null}

      <div className="space-y-3 border-t border-border pt-4">
        <div>
          <p className="text-sm font-semibold">{t("customTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("customHint")}</p>
        </div>
        {custom.length === 0 ? <p className="text-xs text-muted-foreground">{t("customNone")}</p> : null}
        <ul className="flex flex-wrap gap-2">
          {custom.map((n) => (
            <li key={n} className="flex items-center gap-1 rounded-full border border-border ps-3 pe-1 text-sm">
              <span>{n}</span>
              <button
                type="button"
                aria-label={t("customRemove")}
                disabled={customPending}
                className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                onClick={() => startCustom(async () => {
                  const next = custom.filter((x) => x !== n);
                  const r = await setCustomCompaniesAction(next);
                  if (r === "ok") setCustom(next);
                  setCustomState(r === "ok" ? "saved" : r);
                })}
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Input value={newName} maxLength={40} placeholder={t("customName")} onChange={(e) => { setNewName(e.target.value); setCustomState("idle"); }} />
          <Button
            type="button"
            variant="outline"
            disabled={customPending || !newName.trim()}
            onClick={() => startCustom(async () => {
              const name = newName.trim();
              const next = [...custom, name];
              const r = await setCustomCompaniesAction(next);
              if (r === "ok") { setCustom(next); setNewName(""); setUrls((u) => ({ ...u, [name.toLowerCase()]: u[name.toLowerCase()] ?? "" })); }
              setCustomState(r === "ok" ? "saved" : r);
            })}
          >
            {customPending ? <Loader2 className="animate-spin" /> : <Plus />} {t("customAdd")}
          </Button>
        </div>
        {customState === "duplicate" ? <p role="alert" className="text-sm text-destructive">{t("customDuplicate")}</p> : null}
        {customState === "error" ? <p role="alert" className="text-sm text-destructive">{t("error")}</p> : null}
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div>
          <p className="text-sm font-semibold">{t("trackingTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("trackingHint")}</p>
        </div>
        {companies.map((p) => (
          <label key={p.id} className="block space-y-1">
            <span className="text-xs font-medium">{p.name}</span>
            <Input
              dir="ltr"
              inputMode="url"
              placeholder="https://…/track?code={tracking}"
              value={urls[p.id] ?? ""}
              onChange={(e) => {
                setUrls((u) => ({ ...u, [p.id]: e.target.value.trim() }));
                setUrlState("idle");
              }}
            />
          </label>
        ))}
        <Button
          type="button"
          variant="outline"
          disabled={urlPending}
          onClick={() =>
            startUrl(async () => {
              const r = await saveTrackingUrlsAction(urls);
              setUrlState(r === "ok" ? "saved" : r);
            })
          }
        >
          {urlPending ? <Loader2 className="animate-spin" /> : urlState === "saved" ? <Check /> : null}
          {t("saveLinks")}
        </Button>
        {urlState === "saved" ? <p role="status" className="text-sm text-emerald-400 light:text-emerald-700">{t("saved")}</p> : null}
        {urlState === "invalid" ? <p role="alert" className="text-sm text-destructive">{t("linkInvalid")}</p> : null}
        {urlState === "error" ? <p role="alert" className="text-sm text-destructive">{t("error")}</p> : null}
      </div>
    </form>
  );
}
