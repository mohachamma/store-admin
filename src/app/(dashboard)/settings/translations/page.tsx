import { Pencil, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DeleteButton } from "@/components/form/DeleteButton";
import { FormSheet } from "@/components/form/FormSheet";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import type { TranslationTerm } from "@/lib/api/types";
import { requireSession } from "@/lib/auth";
import { termKey } from "@/lib/clothing-terms";
import { cn } from "@/lib/utils";
import { deleteTermAction, saveTermAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("translations") };
}

const round = "grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground";
const PAGE = 200;

async function TermForm({ term }: { term?: TranslationTerm }) {
  const t = await getTranslations("terms");
  return (
    <>
      {term ? <input type="hidden" name="id" value={term.id} /> : null}
      {(
        [
          ["ar", "rtl"],
          ["fr", "ltr"],
          ["en", "ltr"],
        ] as const
      ).map(([k, dir]) => (
        <div key={k} className="space-y-2">
          <Label htmlFor={`term-${term?.id ?? "new"}-${k}`}>{t(k)}</Label>
          <Input id={`term-${term?.id ?? "new"}-${k}`} name={k} dir={dir} maxLength={80} defaultValue={term?.[k] ?? ""} required={k === "ar"} />
        </div>
      ))}
    </>
  );
}

/** Translations the name fields learned: Arabic name → French / English, used to fill those fields by themselves. */
export default async function TranslationsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const token = await requireSession();
  const { q = "" } = await searchParams;
  const [t, all] = await Promise.all([getTranslations("terms"), api.listTerms(token)]);
  const needle = q.trim().toLowerCase();
  const key = termKey(q);
  const found = needle ? all.filter((x) => termKey(x.ar).includes(key) || x.fr.toLowerCase().includes(needle) || x.en.toLowerCase().includes(needle)) : all;
  const items = found.slice(0, PAGE);
  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-3xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <form className="relative min-w-0 flex-1" role="search">
          <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder={t("search")} aria-label={t("search")} className="ps-9" />
        </form>
        <FormSheet trigger={<><Plus className="size-4" /> {t("add")}</>} triggerClassName={cn(buttonVariants({ size: "sm" }))} title={t("add")} action={saveTermAction}>
          <TermForm />
        </FormSheet>
      </div>
      <div className="rounded-[var(--radius-card)] border border-border/60 bg-card p-5 shadow-[var(--shadow-card)] backdrop-blur-xl">
        <p className="mb-3 text-xs text-muted-foreground">{t("count", { count: found.length })}</p>
        {items.length ? (
          <ul className="divide-y divide-border/60">
            {items.map((x) => (
              <li key={x.id} className="flex items-center gap-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="label truncate" dir="rtl">{x.ar}</p>
                  <p className="truncate text-xs text-muted-foreground" dir="ltr">
                    <span className="font-bold">FR</span> {x.fr || "—"} · <span className="font-bold">EN</span> {x.en || "—"}
                  </p>
                </div>
                <FormSheet trigger={<Pencil className="size-4" strokeWidth={1.8} />} triggerClassName={round} title={t("edit")} action={saveTermAction}>
                  <TermForm term={x} />
                </FormSheet>
                <form action={deleteTermAction.bind(null, x.id)}>
                  <DeleteButton />
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">{needle ? t("noMatch") : t("empty")}</p>
        )}
        {found.length > items.length ? <p className="mt-3 text-xs text-muted-foreground">{t("more", { count: found.length - items.length })}</p> : null}
      </div>
      <ul className="list-disc space-y-1 ps-5 text-xs text-muted-foreground">
        <li>{t("note1")}</li>
        <li>{t("note2")}</li>
      </ul>
    </div>
  );
}
