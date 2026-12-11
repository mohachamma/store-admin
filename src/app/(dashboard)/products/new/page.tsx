import { getAccess } from "@/lib/access";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { ProductForm } from "../ProductForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("products"))("newTitle") };
}

export default async function NewProductPage() {
  const token = await requireSession();
  const [categories, brands, guides, access] = await Promise.all([api.listCategories(token), api.listBrands(token), api.listSizeGuides(token), getAccess()]);
  return <ProductForm categories={categories} brands={brands} guides={guides.map((g) => ({ id: g.id, name: g.name }))} showCost={access.permissions.includes("finance")} canDelete={access.permissions.includes("delete")} />;
}
