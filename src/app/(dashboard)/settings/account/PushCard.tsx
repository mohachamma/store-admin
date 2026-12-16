"use client";

import { Bell, BellOff, Loader2, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { subscribePushAction, testPushAction, unsubscribePushAction } from "@/lib/push-actions";

type State = "loading" | "unsupported" | "install" | "denied" | "off" | "on" | "noServer";

const keyBytes = (b64url: string) => {
  const s = atob(b64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64url.length / 4) * 4, "="));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};
const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** New-order notifications on this phone / computer (Web Push through the dashboard's service worker). */
export function PushCard({ publicKey, devices }: { publicKey: string | null; devices: number }) {
  const t = useTranslations("push");
  const [state, setState] = useState<State>("loading");
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    (async () => {
      let s: State;
      if (!publicKey) s = "noServer";
      else if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) s = isIos() && !standalone() ? "install" : "unsupported";
      else if (Notification.permission === "denied") s = "denied";
      else {
        const reg = await navigator.serviceWorker.getRegistration("/");
        const sub = await reg?.pushManager.getSubscription();
        s = sub ? "on" : "off";
      }
      if (alive) setState(s);
    })().catch(() => alive && setState("unsupported"));
    return () => {
      alive = false;
    };
  }, [publicKey]);

  const enable = () =>
    start(async () => {
      setNote(null);
      try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
        const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey!) }));
        const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
        const r = await subscribePushAction(json);
        if (!r.ok) {
          await sub.unsubscribe().catch(() => {});
          return setNote(r.code === "push_not_configured" ? t("noServer") : t("error"));
        }
        setState("on");
        setNote(t("enabled"));
      } catch {
        setNote(t("error"));
      }
    });

  const disable = () =>
    start(async () => {
      setNote(null);
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await unsubscribePushAction(sub.endpoint);
        await sub.unsubscribe().catch(() => {});
      }
      setState("off");
    });

  const test = () =>
    start(async () => {
      const r = await testPushAction();
      setNote(r.ok ? (r.sent ? t("testSent") : t("testNone")) : t("error"));
    });

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2">
        <Bell className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="space-y-1">
          <p className="text-sm font-medium">{t("title")}</p>
          <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
          {devices > 0 ? <p className="text-xs text-muted-foreground">{t("devices", { n: devices })}</p> : null}
        </div>
      </div>
      {state === "loading" ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : null}
      {state === "noServer" || state === "unsupported" || state === "install" || state === "denied" ? (
        <p className="rounded-xl bg-secondary p-3 text-xs">{t(`state.${state}`)}</p>
      ) : null}
      {state === "off" ? (
        <Button type="button" onClick={enable} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Bell />} {t("enable")}
        </Button>
      ) : null}
      {state === "on" ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={test} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <Send />} {t("test")}
          </Button>
          <Button type="button" variant="outline" onClick={disable} disabled={pending}>
            <BellOff /> {t("disable")}
          </Button>
        </div>
      ) : null}
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}
