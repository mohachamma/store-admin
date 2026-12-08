import { ArrowDown, ArrowUp, Pencil, Plus } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { DeleteButton } from "@/components/form/DeleteButton";
import { FormSheet } from "@/components/form/FormSheet";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { api } from "@/lib/api";
import { formatDZD } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deleteLookAction, moveLookAction, saveLookAction } from "./home-actions";
import { LookForm } from "./LookForm";

/** Looks: outfit photos in a row on the home page (and on their collection's page); tapping one opens its "shop the look" sheet. */
export async function LooksSection({ token }: { token: string }) {
  const locale = (await getLocale()) as Locale;
  const [t, looks, collections, products] = await Promise.all([getTranslations("looks"), api.listLooks(token), api.listCollections(token), api.listProducts(token, { limit: 100 }, locale)]);
  const name = (n: { ar: string; fr: string }) => (locale === "fr" && n.fr ? n.fr : n.ar);
  const cols = collections.map((c) => ({ id: c.id, name: name(c.title) || c.slug }));
  const colName = new Map(cols.map((c) => [c.id, c.name]));
  const pickable = products.items.map((p) => ({ id: p.id, name: p.name, image: p.image, price: p.price }));
  const prodName = new Map(pickable.map((p) => [p.id, p.name]));
  const round = "grid size-9 place-items-center rounded-full transition hover:bg-secondary disabled:opacity-30";
  return (
    <>
      <div className="flex justify-end">
        <FormSheet trigger={<><Plus className="size-4" /> {t("add")}</>} triggerClassName={cn(buttonVariants())} title={t("add")} action={saveLookAction}>
          <LookForm collections={cols} products={pickable} />
        </FormSheet>
      </div>
      {looks.length === 0 ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-border py-10 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-border rounded-[var(--radius-card)] border border-border">
          {looks.map((l, i) => (
            <li key={l.id} className="flex items-center gap-3 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of uploaded image */}
              <img src={l.imageUrl} alt="" className="h-16 w-11 shrink-0 rounded-xl bg-secondary object-cover" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-sm font-semibold">{name(l.name) || (l.productIds[0] ? prodName.get(l.productIds[0]) ?? t("product") : t("noProduct"))}</p>
                <div className="flex flex-wrap gap-1.5">
                  {!l.isPublished ? <Badge variant="secondary">{t("hidden")}</Badge> : null}
                  <Badge variant="info">{l.collectionId ? colName.get(l.collectionId) ?? t("collection") : t("homeOnly")}</Badge>
                  {l.productIds.length > 1 ? <Badge variant="secondary">{t("products", { n: l.productIds.length })}</Badge> : null}
                  {l.discountPercent ? (
                    <Badge variant="success">
                      -{l.discountPercent}% · {formatDZD(l.piecesTotal - Math.floor((l.piecesTotal * l.discountPercent) / 100), locale)}
                    </Badge>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center">
                <form action={moveLookAction.bind(null, l.id, -1)}>
                  <button type="submit" disabled={i === 0} aria-label="↑" className={round}><ArrowUp className="size-4" strokeWidth={1.8} /></button>
                </form>
                <form action={moveLookAction.bind(null, l.id, 1)}>
                  <button type="submit" disabled={i === looks.length - 1} aria-label="↓" className={round}><ArrowDown className="size-4" strokeWidth={1.8} /></button>
                </form>
                <FormSheet trigger={<Pencil className="size-4" strokeWidth={1.8} />} triggerClassName={round} title={t("edit")} action={saveLookAction}>
                  <LookForm look={l} collections={cols} products={pickable} />
                </FormSheet>
                <form action={deleteLookAction.bind(null, l.id)}>
                  <DeleteButton />
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
