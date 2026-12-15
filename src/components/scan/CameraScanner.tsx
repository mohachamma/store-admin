"use client";

import { Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

/** Short beep + vibration when a code is read (best effort). */
export function scanFeedback(ok = true) {
  try {
    navigator.vibrate?.(ok ? 60 : [40, 60, 40]);
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = ok ? 1250 : 330;
    g.gain.value = 0.08;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + (ok ? 0.09 : 0.25));
    o.onended = () => void ctx.close();
  } catch {
    /* no sound: fine */
  }
}

/**
 * Full-screen camera view that reads barcodes (EAN-13/8, UPC, Code 128/39, ITF) with the rear camera.
 * `continuous`: stays open after a read (the same code is ignored for 1.5 s) so many labels can be scanned in a row.
 */
export function CameraScanner({ onCode, onClose, continuous = false, last }: { onCode: (code: string) => void; onClose: () => void; continuous?: boolean; last?: string | null }) {
  const t = useTranslations("scan");
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"starting" | "on" | "denied" | "error">("starting");
  const cb = useRef(onCode);
  useEffect(() => {
    cb.current = onCode;
  }, [onCode]);

  useEffect(() => {
    let stop: (() => void) | null = null;
    let cancelled = false;
    let lastCode = "";
    let lastAt = 0;
    (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
        const hints = new Map<number, unknown>([
          [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.ITF]],
        ]);
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
        if (cancelled || !video.current) return;
        const controls = await reader.decodeFromConstraints({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } }, video.current, (result) => {
          if (!result) return;
          const code = result.getText().trim();
          const now = Date.now();
          if (!code || (code === lastCode && now - lastAt < 1500)) return;
          lastCode = code;
          lastAt = now;
          scanFeedback(true);
          cb.current(code);
          if (!continuous) controls.stop();
        });
        stop = () => controls.stop();
        if (cancelled) stop();
        else setState("on");
      } catch (e) {
        if (!cancelled) setState((e as Error).name === "NotAllowedError" ? "denied" : "error");
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [continuous]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label={t("camera")}>
      <div className="flex items-center justify-between p-4">
        <p className="text-sm font-semibold">{continuous ? t("cameraContinuous") : t("camera")}</p>
        <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full bg-white/15" aria-label={t("close")}>
          <X className="size-5" />
        </button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={video} className="absolute inset-0 size-full object-cover" playsInline muted />
        <div className="pointer-events-none absolute inset-x-8 top-1/2 h-32 -translate-y-1/2 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgb(0_0_0/0.35)]">
          <div className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80" />
        </div>
        {state === "starting" ? <div className="absolute inset-0 grid place-items-center"><Loader2 className="size-8 animate-spin" /></div> : null}
        {state === "denied" || state === "error" ? (
          <div className="absolute inset-0 grid place-items-center p-8 text-center text-sm">{state === "denied" ? t("denied") : t("noCamera")}</div>
        ) : null}
      </div>
      <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-sm">
        {last ? <p dir="ltr" className="font-mono">{last}</p> : <p className="text-white/70">{t("aim")}</p>}
        {continuous ? (
          <button type="button" onClick={onClose} className="mt-3 h-11 w-full rounded-full bg-white text-sm font-semibold text-black">{t("done")}</button>
        ) : null}
      </div>
    </div>
  );
}
