"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { SwitchField } from "@/components/form/fields";
import { SaveButton } from "@/components/form/SaveButton";
import type { ReviewSettings } from "@/lib/api/types";
import { replyReviewAction, saveReviewSettingsAction } from "./actions";

/** The store's public answer under a review (empty + save = remove it). */
export function ReplyForm({ id, reply }: { id: string; reply: string | null }) {
  const t = useTranslations("reviews");
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(replyReviewAction.bind(null, id), {});
  if (!open && !state.error) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
        {reply ? t("editReply") : t("reply")}
      </button>
    );
  }
  return (
    <form action={action} className="space-y-2">
      <textarea
        name="reply"
        rows={3}
        maxLength={1000}
        defaultValue={reply ?? ""}
        placeholder={t("replyPlaceholder")}
        aria-label={t("reply")}
        className="w-full rounded-xl border border-transparent bg-secondary px-4 py-3 text-sm outline-none transition focus-visible:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/15"
      />
      {state.error ? <p role="alert" className="text-xs text-destructive">{state.error}</p> : null}
      <div className="flex items-center gap-3">
        <SaveButton pending={pending} saved={state.ok} />
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-muted-foreground hover:text-foreground">{t("close")}</button>
      </div>
      <p className="text-[11px] text-muted-foreground">{t("replyHint")}</p>
    </form>
  );
}

export function ReviewSettingsForm({ value }: { value: ReviewSettings }) {
  const t = useTranslations("reviews");
  const [state, action, pending] = useActionState(saveReviewSettingsAction, {});
  return (
    <form action={action} className="space-y-4">
      <SwitchField name="enabled" label={t("settings.enabled")} hint={t("settings.enabledHint")} defaultChecked={value.enabled} />
      <SwitchField name="autoPublish" label={t("settings.autoPublish")} hint={t("settings.autoPublishHint")} defaultChecked={value.autoPublish} />
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      <SaveButton pending={pending} saved={state.ok} />
    </form>
  );
}
