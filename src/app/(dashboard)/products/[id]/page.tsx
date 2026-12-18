import { getAccess } from "@/lib/access";
import { Tags } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { ProductForm } from "../ProductForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("products"))("editTitle") };
}

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = await requireSession();
  const product = await api.getProduct(token, id).catch((e: { status?: number }) => {
    if (e.status === 404 || e.status === 422) notFound();
    throw e;
  });
  const [categories, brands, guides, access, tl] = await Promise.all([api.listCategories(token), api.listBrands(token), api.listSizeGuides(token), getAccess(), getTranslations("labels")]);
  const owners = access.ownProductsOnly ? [] : await api.listProductOwners(token).catch(() => []);
  return (
    <div className="space-y-3">
      <Link href={`/products/labels?product=${product.id}`} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-secondary">
        <Tags className="size-3.5" /> {tl("fromProduct")}
      </Link>
      <ProductForm product={product} categories={categories} brands={brands} guides={guides.map((g) => ({ id: g.id, name: g.name }))} owners={owners} showCost={access.permissions.includes("finance")} canDelete={access.permissions.includes("delete")} />
    </div>
  );
}
