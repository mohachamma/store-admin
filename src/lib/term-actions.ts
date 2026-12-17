"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import type { TranslationTerm, TranslationTermInput } from "@/lib/api/types";
import { requireSession } from "@/lib/auth";

const clean = (t: TranslationTermInput): TranslationTermInput => ({ ar: t.ar.trim().slice(0, 80), fr: t.fr.trim().slice(0, 80), en: t.en.trim().slice(0, 80) });

/** The translations the name fields learned (an empty list when they cannot be read: the dictionary still works). */
export async function termsAction(): Promise<{ ar: string; fr: string; en: string }[]> {
  try {
    return (await api.listTerms(await requireSession())).map((t) => ({ ar: t.ar, fr: t.fr, en: t.en }));
  } catch {
    return [];
  }
}

/** Remembers an Arabic name with the French / English the owner typed. Never blocks the form's own save. */
export async function learnTermAction(term: TranslationTermInput): Promise<TranslationTerm | null> {
  const t = clean(term);
  if (!/[\u0600-\u06FF]/.test(t.ar) || (!t.fr && !t.en)) return null;
  try {
    const saved = await api.learnTerm(await requireSession(), t);
    revalidatePath("/settings/translations");
    return saved;
  } catch {
    return null;
  }
}
