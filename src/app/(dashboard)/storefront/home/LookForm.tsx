import { getTranslations } from "next-intl/server";
import { Field, I18nFields, SwitchField } from "@/components/form/fields";
import { ImageField } from "@/components/form/ImageField";
import type { AdminLook } from "@/lib/api/types";
import { ProductPicker } from "../../catalog/ProductPicker";

type Option = { id: string; name: string };

export async function LookForm({ look, collections, products }: { look?: AdminLook; collections: Option[]; products: { id: string; name: string; image: string | null }[] }) {
  const t = await getTranslations("looks");
  return (
    <>
      {look ? <input type="hidden" name="id" value={look.id} /> : null}
      <ImageField name="image" label={t("image")} currentUrl={look?.imageUrl ?? null} maxSize={1200} />
      <I18nFields name="alt" label={t("alt")} defaults={look?.alt} />
      <Field label={t("collection")} htmlFor="look-collection" hint={t("collectionHint")}>
        <select id="look-collection" name="collectionId" defaultValue={look?.collectionId ?? ""} className="h-11 w-full rounded-full border border-border bg-transparent px-4 text-sm">
          <option value="">{t("homeOnly")}</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </Field>
      <ProductPicker products={products} selected={look?.productIds ?? []} legend={t("pickLegend")} hint={t("productsHint")} max={12} />
      <SwitchField name="isPublished" label={t("published")} defaultChecked={look?.isPublished ?? true} />
    </>
  );
}
