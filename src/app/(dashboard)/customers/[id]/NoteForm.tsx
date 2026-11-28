"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { saveNoteAction } from "./actions";

export function NoteForm({ id, note }: { id: string; note: string }) {
  const t = useTranslations("customers");
  const [state, action, pending] = useActionState(saveNoteAction.bind(null, id), {});
  return (
    <form action={action} className="space-y-3">
      <textarea
        name="note"
        rows={4}
        maxLength={500}
        defaultValue={note}
        placeholder={t("notePlaceholder")}
        className="w-full rounded-xl border border-transparent bg-secondary px-4 py-3 text-sm outline-none transition focus-visible:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/15"
      />
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-emerald-400 light:text-emerald-700">{t("saved")}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : null} {t("saveNote")}</Button>
    </form>
  );
}
