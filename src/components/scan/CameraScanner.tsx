"use client";

import { Camera, Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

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

const FORMATS = ["EAN_13", "EAN_8", "UPC_A", "UPC_E", "CODE_128", "CODE_39", "ITF"] as const;

async function makeReader(tryHarder = false) {
  const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
  const hints = new Map<number, unknown>([[DecodeHintType.POSSIBLE_FORMATS, FORMATS.map((f) => BarcodeFormat[f])]]);
  if (tryHarder) hints.set(DecodeHintType.TRY_HARDER, true);
  return new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
}

/** Reads a barcode from a photo (the phone's own camera app): shrunk first, then tried as is and turned a quarter. */
async function readPhoto(file: File): Promise<string | null> {
  const reader = await makeReader(true);
  const bitmap = await createImageBitmap(file);
  try {
    for (const max of [1600, 1000]) {
      for (const turn of [false, true]) {
        const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
        const w = Math.round(bitmap.width * scale);
        const h = Math.round(bitmap.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = turn ? h : w;
        canvas.height = turn ? w : h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        if (turn) {
          ctx.translate(h, 0);
          ctx.rotate(Math.PI / 2);
        }
        ctx.drawImage(bitmap, 0, 0, w, h);
        try {
          const code = reader.decodeFromCanvas(canvas).getText().trim();
          if (code) return code;
        } catch {
          /* not found at this size / angle */
        }
      }
    }
    return null;
  } finally {
    bitmap.close();
  }
}

/**
 * Full-screen camera view that reads barcodes (EAN-13/8, UPC, Code 128/39, ITF) with the rear camera.
 * `continuous`: stays open after a read (the same code is ignored for 1.5 s) so many labels can be scanned in a row.
 */
export function CameraScanner({ onCode, onClose, continuous = false, last }: { onCode: (code: string) => void; onClose: () => void; continuous?: boolean; last?: string | null }) {
  const t = useTranslations("scan");
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"starting" | "on" | "denied" | "error" | "unsupported">("starting");
  const [photo, setPhoto] = useState<"idle" | "reading" | "none">("idle");
  const photoInput = useRef<HTMLInputElement>(null);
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
      // In-app browsers (Facebook, Instagram…) and plain http pages have no live camera: offer the photo instead.
      if (!navigator.mediaDevices?.getUserMedia) {
        setState("unsupported");
        return;
      }
      // Some phones never answer: after 10 s, offer the photo.
      const slow = setTimeout(() => {
        if (!cancelled) setState((s) => (s === "starting" ? "error" : s));
      }, 10_000);
      try {
        const v = video.current;
        if (v) {
          // iPhones only show a camera stream in a muted, inline video.
          v.muted = true;
          v.setAttribute("muted", "");
          v.setAttribute("playsinline", "");
        }
        const reader = await makeReader();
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
        clearTimeout(slow);
        // Some phones start the stream paused (black picture while the camera light is on).
        setTimeout(() => {
          const v = video.current;
          if (!cancelled && v && (v.paused || v.videoWidth === 0)) void v.play().catch(() => {});
        }, 1200);
        if (cancelled) stop();
        else setState("on");
      } catch (e) {
        clearTimeout(slow);
        const name = (e as Error).name;
        if (!cancelled) setState(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "error");
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [continuous]);

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhoto("reading");
    try {
      const code = await readPhoto(file);
      if (code) {
        scanFeedback(true);
        setPhoto("idle");
        cb.current(code);
        if (!continuous) onClose();
        return;
      }
    } catch {
      /* unreadable photo */
    }
    scanFeedback(false);
    setPhoto("none");
  };

  const failed = state === "denied" || state === "error" || state === "unsupported";

  // Rendered on <body>: inside a frosted-glass card (backdrop-filter) phones draw the video black
  // and `fixed` is pinned to the card instead of the screen.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label={t("camera")}>
      <div className="flex items-center justify-between p-4">
        <p className="text-sm font-semibold">{continuous ? t("cameraContinuous") : t("camera")}</p>
        <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full bg-white/15" aria-label={t("close")}>
          <X className="size-5" />
        </button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={video} className="absolute inset-0 size-full object-cover" playsInline muted autoPlay />
        <div className="pointer-events-none absolute inset-x-8 top-1/2 h-32 -translate-y-1/2 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgb(0_0_0/0.35)]">
          <div className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80" />
        </div>
        {state === "starting" ? <div className="absolute inset-0 grid place-items-center"><Loader2 className="size-8 animate-spin" /></div> : null}
        {failed ? (
          <div className="absolute inset-0 grid place-items-center bg-black p-8 text-center text-sm">
            <div className="space-y-4">
              <p>{state === "denied" ? t("denied") : state === "unsupported" ? t("unsupported") : t("noCamera")}</p>
              <p className="text-white/70">{t("photoHint")}</p>
            </div>
          </div>
        ) : null}
      </div>
      <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-sm">
        {last ? <p dir="ltr" className="font-mono">{last}</p> : failed ? null : <p className="text-white/70">{t("aim")}</p>}
        {photo === "none" ? <p className="mt-2 text-amber-300">{t("photoNone")}</p> : null}
        <input ref={photoInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
        <button
          type="button"
          disabled={photo === "reading"}
          onClick={() => photoInput.current?.click()}
          className={`mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold disabled:opacity-60 ${failed ? "bg-white text-black" : "bg-white/15 text-white"}`}
        >
          {photo === "reading" ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
          {photo === "reading" ? t("photoReading") : t("photo")}
        </button>
        {continuous ? (
          <button type="button" onClick={onClose} className="mt-3 h-11 w-full rounded-full bg-white text-sm font-semibold text-black">{t("done")}</button>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
