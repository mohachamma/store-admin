import { getTranslations } from "next-intl/server";
import { Field, I18nFields, SwitchField } from "@/components/form/fields";
import { ImageField } from "@/components/form/ImageField";
import type { AdminLook } from "@/lib/api/types";
import { LookPieces } from "./LookPieces";

type Option = { id: string; name: string };

export async function LookForm({ look, collections, products }: { look?: AdminLook; collections: Option[]; products: { id: string; name: string; image: string | null; price: number | null }[] }) {
  const t = await getTranslations("looks");
  return (
    <>
      {look ? <input type="hidden" name="id" value={look.id} /> : null}
      <ImageField name="image" label={t("image")} currentUrl={look?.imageUrl ?? null} maxSize={1200} cutout trim />
      <I18nFields name="name" label={t("name")} defaults={look?.name} />
      <I18nFields name="alt" label={t("alt")} defaults={look?.alt} />
      <Field label={t("collection")} htmlFor="look-collection" hint={t("collectionHint")}>
        <select id="look-collection" name="collectionId" defaultValue={look?.collectionId ?? ""} className="h-11 w-full rounded-full border border-border bg-transparent px-4 text-sm">
          <option value="">{t("homeOnly")}</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </Field>
      <LookPieces products={products} selected={look?.productIds ?? []} colors={look?.productColors ?? []} percent={look?.discountPercent ?? null} versions={look?.versions ?? []} />
      <SwitchField name="isPublished" label={t("published")} defaultChecked={look?.isPublished ?? true} />
    </>
  );
}
