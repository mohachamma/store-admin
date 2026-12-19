"use client";

import { Camera, ScanBarcode } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { CameraScanner } from "./CameraScanner";

/**
 * One field for both ways of scanning: a USB / Bluetooth scanner types the code and presses Enter in the field
 * (it keeps the focus), and the camera button opens the phone camera. Each code goes to `onCode`.
 * `paused`: a window needs the screen (an unknown code to link): the camera closes meanwhile — it covered that window
 * and kept reading the same label — and opens again by itself once the window is closed.
 */
export function ScanField({ onCode, continuous = false, busy = false, paused = false, last, autoFocus = true }: { onCode: (code: string) => void; continuous?: boolean; busy?: boolean; paused?: boolean; last?: string | null; autoFocus?: boolean }) {
  const t = useTranslations("scan");
  const [value, setValue] = useState("");
  const [camera, setCamera] = useState(false);
  const [resume, setResume] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- follows the parent's window: close the camera, then reopen it */
    if (paused && camera) {
      setCamera(false);
      setResume(true);
    } else if (!paused && resume) {
      setResume(false);
      setCamera(true);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [paused, camera, resume]);
  const send = (raw: string) => {
    const code = raw.trim();
    if (code) onCode(code);
  };
  return (
    <div className="flex gap-2">
      <label className="relative flex-1">
        <span className="sr-only">{t("field")}</span>
        <ScanBarcode className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              send(value);
              setValue("");
            }
          }}
          autoFocus={autoFocus}
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          dir="ltr"
          disabled={busy}
          placeholder={t("placeholder")}
          className="h-12 w-full rounded-xl border border-transparent bg-secondary ps-9 pe-3 font-mono text-sm outline-none transition focus-visible:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/15"
        />
      </label>
      <button
        type="button"
        onClick={() => setCamera(true)}
        className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-paper"
      >
        <Camera className="size-4" /> <span className="hidden sm:inline">{t("cameraButton")}</span>
      </button>
      {camera && !paused ? (
        <CameraScanner
          continuous={continuous}
          last={last}
          onCode={(c) => {
            send(c);
            if (!continuous) setCamera(false);
          }}
          onClose={() => {
            setCamera(false);
            setResume(false);
            input.current?.focus();
          }}
        />
      ) : null}
    </div>
  );
}
