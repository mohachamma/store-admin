"use client";

import { KeyRound, Loader2, Mail, RefreshCw, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import type { FormState } from "@/components/form/FormSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { inviteAdminAction } from "./actions";
import { AccessPicker } from "./team/AccessPicker";

const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** 10 easy-to-read characters (no 0/O, 1/l/I), to hand over by phone or on paper. */
export function makePassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Add a member: create the account with a password the owner hands over (default), or send an invitation email. */
export function InviteForm() {
  const t = useTranslations("settings");
  const [mode, setMode] = useState<"password" | "invite">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [done, setDone] = useState<{ email: string; password: string | null } | null>(null);
  const [state, action, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const next = await inviteAdminAction(prev, form);
    if (next.ok) {
      setDone({ email: String(form.get("email") ?? "").trim().toLowerCase(), password: form.get("mode") === "password" ? String(form.get("password") ?? "") : null });
      setEmail("");
      setPassword("");
    } else setDone(null);
    return next;
  }, {});

  return (
    <form action={action} className="space-y-3">
      <div role="radiogroup" aria-label={t("addHow")} className="grid gap-2 sm:grid-cols-2">
        {(["password", "invite"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "flex items-start gap-2 rounded-2xl border p-3 text-start text-sm transition-colors",
              mode === m ? "border-primary bg-primary/10" : "border-border hover:border-foreground/40",
            )}
          >
            {m === "password" ? <KeyRound className="mt-0.5 size-4 shrink-0" /> : <Mail className="mt-0.5 size-4 shrink-0" />}
            <span>
              <span className="block font-semibold">{t(m === "password" ? "modePassword" : "modeInvite")}</span>
              <span className="block text-[11px] text-muted-foreground">{t(m === "password" ? "modePasswordHint" : "modeInviteHint")}</span>
            </span>
          </button>
        ))}
      </div>
      <input type="hidden" name="mode" value={mode} />
      <Input name="email" type="email" dir="ltr" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" aria-label={t("inviteEmail")} />
      {mode === "password" ? (
        <div className="flex gap-2">
          <Input
            name="password"
            type="text"
            dir="ltr"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("passwordPlaceholder")}
            aria-label={t("password")}
          />
          <Button type="button" variant="outline" className="shrink-0" onClick={() => setPassword(makePassword())}>
            <RefreshCw /> {t("generate")}
          </Button>
        </div>
      ) : null}
      <AccessPicker />
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <UserPlus />} {t(mode === "password" ? "create" : "invite")}
      </Button>
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      {done && !state.error ? (
        <div role="status" className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
          {done.password ? (
            <>
              <p className="font-semibold">{t("created")}</p>
              <p className="mt-1 text-muted-foreground">{t("createdHint")}</p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1" dir="ltr">
                <dt className="text-muted-foreground">{t("inviteEmail")}</dt>
                <dd className="select-all font-mono">{done.email}</dd>
                <dt className="text-muted-foreground">{t("password")}</dt>
                <dd className="select-all font-mono">{done.password}</dd>
              </dl>
            </>
          ) : (
            <p>{t("invited")}</p>
          )}
        </div>
      ) : null}
    </form>
  );
}
