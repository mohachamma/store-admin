"use client";

import { CheckCircle2, CircleAlert, FlaskConical, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState, useTransition } from "react";
import { SwitchField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AdminTracking } from "@/lib/api/types";
import { saveTrackingAction, testTrackingAction } from "./actions";

const LANGS = [
  { key: "ar", label: "AR", dir: "rtl" },
  { key: "fr", label: "FR", dir: "ltr" },
  { key: "en", label: "EN", dir: "ltr" },
] as const;
const MOMENTS = ["placed", "confirmed", "delivered"] as const;

function PlatformCard({ platform, value }: { platform: "meta" | "tiktok"; value: AdminTracking["meta"] }) {
  const t = useTranslations("tracking");
  const [testing, startTest] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const test = () =>
    startTest(async () => {
      const r = await testTrackingAction(platform);
      setResult(r.ok ? { ok: true, text: t("testSent") } : { ok: false, text: r.code === "test_code_required" ? t("testNeedsCode") : `${t("testFailed")} ${r.error ?? ""}` });
    });
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{t(`${platform}.title`)}</CardTitle>
          <p className="mt-1 text-[11px] text-muted-foreground">{t(`${platform}.hint`)}</p>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <SwitchField name={`${platform}.enabled`} label={t("enabled")} hint={t("enabledHint")} defaultChecked={value.enabled} />
        <label className="block space-y-2 text-xs font-semibold text-foreground/80">
          {t("pixelId")}
          <Input name={`${platform}.pixelId`} dir="ltr" maxLength={30} defaultValue={value.pixelId} placeholder={platform === "meta" ? "123456789012345" : "C4ABCDEFGHIJ1234567"} />
          <span className="block text-[11px] font-normal text-muted-foreground">{t(`${platform}.idHint`)}</span>
        </label>
        <div className={value.serverReady ? "flex items-start gap-2 rounded-2xl bg-emerald-500/10 p-3 text-xs text-emerald-400 light:text-emerald-700" : "flex items-start gap-2 rounded-2xl bg-amber-500/10 p-3 text-xs text-amber-300 light:text-amber-800"}>
          {value.serverReady ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <CircleAlert className="mt-0.5 size-4 shrink-0" />}
          <span>{value.serverReady ? t("serverReady") : t(`${platform}.serverMissing`)}</span>
        </div>
        <label className="block space-y-2 text-xs font-semibold text-foreground/80">
          {t("testCode")}
          <Input name={`${platform}.testEventCode`} dir="ltr" maxLength={40} defaultValue={value.testEventCode} placeholder={platform === "meta" ? "TEST12345" : "TEST67890"} />
          <span className="block text-[11px] font-normal text-muted-foreground">{t(`${platform}.testHint`)}</span>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" size="sm" onClick={test} disabled={testing}>
            {testing ? <Loader2 className="animate-spin" /> : <FlaskConical />} {t("sendTest")}
          </Button>
          {result ? <span role="status" className={result.ok ? "text-xs text-emerald-400 light:text-emerald-700" : "text-xs text-destructive"}>{result.text}</span> : null}
        </div>
        <p className="text-[11px] text-muted-foreground">{t("testSaveFirst")}</p>
      </CardContent>
    </Card>
  );
}

/** Meta + TikTok pixels, server sending (Conversions API / Events API), when a purchase counts and the cookie consent bar. */
export function TrackingForm({ value }: { value: AdminTracking }) {
  const t = useTranslations("tracking");
  const tf = useTranslations("form");
  const [state, action, pending] = useActionState(saveTrackingAction, {});
  return (
    <form action={action} className="max-w-3xl space-y-4">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <PlatformCard platform="meta" value={value.meta} />
        <PlatformCard platform="tiktok" value={value.tiktok} />
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("purchaseOn")}</CardTitle>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("purchaseOnHint")}</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {MOMENTS.map((m) => (
            <label key={m} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border p-3 transition has-[:checked]:border-ink has-[:checked]:bg-ink/10">
              <input type="radio" name="purchaseOn" value={m} defaultChecked={value.purchaseOn === m} className="mt-1 accent-[var(--ink)]" />
              <span>
                <span className="block text-sm font-medium">{t(`moments.${m}`)}{m === "confirmed" ? ` · ${t("recommended")}` : ""}</span>
                <span className="block text-[11px] text-muted-foreground">{t(`moments.${m}Hint`)}</span>
              </span>
            </label>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("consent")}</CardTitle>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("consentHint")}</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <SwitchField name="consentRequired" label={t("consentRequired")} hint={t("consentRequiredHint")} defaultChecked={value.consent.required} />
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-foreground/80">{t("consentText")}</legend>
            <p className="text-[11px] text-muted-foreground">{t("consentTextHint")}</p>
            {LANGS.map((l) => (
              <div key={l.key} className="flex items-start gap-2">
                <span className="mt-3 w-7 shrink-0 text-center text-[10px] font-bold text-muted-foreground">{l.label}</span>
                <textarea
                  name={`consentText.${l.key}`}
                  rows={2}
                  maxLength={400}
                  dir={l.dir}
                  defaultValue={value.consent.text[l.key]}
                  aria-label={`${t("consentText")} (${l.label})`}
                  className="w-full rounded-xl border border-transparent bg-secondary px-4 py-3 text-sm outline-none transition focus-visible:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/15"
                />
              </div>
            ))}
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t("privacy")}</CardTitle></CardHeader>
        <CardContent>
          <p className="text-xs leading-relaxed text-muted-foreground">{t("privacyText")}</p>
        </CardContent>
      </Card>

      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-emerald-400 light:text-emerald-700">{tf("saved")}</p> : null}
      <Button type="submit" size="lg" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : null} {tf("save")}</Button>
    </form>
  );
}
