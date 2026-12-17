"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { api } from "@/lib/api";
import type { AdminVariantRow } from "@/lib/api/types";
import { requireSession } from "@/lib/auth";

export type ScanResult<T> = { ok: true; data: T } | { ok: false; code: string };

const fail = (e: unknown): { ok: false; code: string } => {
  const err = e as { status?: number; code?: string };
  return { ok: false, code: err.status && err.status < 500 ? (err.code ?? `http_${err.status}`) : "server" };
};

/** The variant whose label carries this code (null = unknown code). */
export async function lookupCodeAction(code: string): Promise<ScanResult<AdminVariantRow | null>> {
  try {
    return { ok: true, data: await api.lookupCode(await requireSession(), code.slice(0, 64), await getLocale()) };
  } catch (e) {
    return fail(e);
  }
}

/** Variants matching a name (to link an unknown code to the right size / color). */
export async function findVariantsAction(q: string): Promise<ScanResult<AdminVariantRow[]>> {
  try {
    const r = await api.listVariants(await requireSession(), { q: q.trim().slice(0, 80), limit: 40 }, await getLocale());
    return { ok: true, data: r.items };
  } catch (e) {
    return fail(e);
  }
}

/** Links a scanned code to a variant (or removes it with null). */
export async function linkCodeAction(variantId: string, code: string | null): Promise<ScanResult<AdminVariantRow>> {
  try {
    const row = await api.setBarcode(await requireSession(), variantId, code, await getLocale());
    revalidatePath("/products");
    return { ok: true, data: row };
  } catch (e) {
    return fail(e);
  }
}

/** Goods received: adds the quantities to the stock. */
export async function receiveAction(items: { variantId: string; quantity: number }[]): Promise<ScanResult<{ units: number; updated: number }>> {
  try {
    const r = await api.receiveStock(await requireSession(), items.filter((i) => i.quantity > 0));
    revalidatePath("/products");
    revalidatePath("/products/inventory");
    return { ok: true, data: { units: r.units, updated: r.updated } };
  } catch (e) {
    return fail(e);
  }
}

/** Gives the store's own codes to the chosen variants that have none (for labels). */
export async function assignCodesAction(variantIds: string[]): Promise<ScanResult<Record<string, string>>> {
  try {
    const r = await api.assignBarcodes(await requireSession(), variantIds);
    return { ok: true, data: Object.fromEntries(r.items.map((i) => [i.variantId, i.barcode])) };
  } catch (e) {
    return fail(e);
  }
}

/** Variants for the labels screen: a search, or every size of one product. */
export async function labelVariantsAction(q: string, productId?: string): Promise<ScanResult<AdminVariantRow[]>> {
  try {
    const r = await api.listVariants(await requireSession(), { q: q.trim().slice(0, 80) || undefined, productId, limit: 100 }, await getLocale());
    return { ok: true, data: r.items };
  } catch (e) {
    return fail(e);
  }
}

/** Variants to count: a category (with its sub-categories), one product, or the whole shop. */
export async function stockScopeAction(scope: { categoryId?: string; productId?: string }): Promise<ScanResult<AdminVariantRow[]>> {
  try {
    const token = await requireSession();
    const locale = await getLocale();
    const rows: AdminVariantRow[] = [];
    // Pages of 1000 until everything is loaded (a shop rarely has more than a few thousand sizes).
    for (let offset = 0; offset < 20000; offset += 1000) {
      const r = await api.listVariants(token, { categoryId: scope.categoryId, productId: scope.productId, limit: 1000, offset }, locale);
      rows.push(...r.items);
      if (rows.length >= r.total || r.items.length === 0) break;
    }
    return { ok: true, data: rows };
  } catch (e) {
    return fail(e);
  }
}

/** Stock count: applies the differences found on the shelves. */
export async function countStockAction(items: { variantId: string; expected: number; counted: number }[]): Promise<ScanResult<{ updated: number; missing: number; extra: number }>> {
  try {
    const r = await api.countStock(await requireSession(), items);
    revalidatePath("/products");
    revalidatePath("/products/inventory");
    return { ok: true, data: { updated: r.updated, missing: r.missing, extra: r.extra } };
  } catch (e) {
    return fail(e);
  }
}

export type ScanCategory = { id: string; name: string; depth: number };

/** Categories for the "new product from a scan" form (names in the dashboard language, tree order). */
export async function scanCategoriesAction(): Promise<ScanResult<ScanCategory[]>> {
  try {
    const [cats, locale] = await Promise.all([api.listCategories(await requireSession()), getLocale()]);
    const nameOf = (n: { ar?: string; fr?: string }) => (locale === "fr" ? n.fr : n.ar) || n.ar || n.fr || "—";
    return { ok: true, data: cats.map((c) => ({ id: c.id, name: nameOf(c.name), depth: c.depth })) };
  } catch (e) {
    return fail(e);
  }
}

export type QuickVariant = { code: string; color: string; size: string; price: number; costPrice: number | null };

import { learnedFrom, translateClothing } from "@/lib/clothing-terms";

const ARABIC = /[\u0600-\u06FF]/;
const money = (n: number | null) => (n === null || !Number.isFinite(n) ? null : Math.max(0, Math.min(10_000_000, Math.round(n))));
const variantOf = (v: QuickVariant) => ({
  size: v.size.trim().slice(0, 20) || "—",
  color: v.color.trim().slice(0, 40),
  colorHex: null,
  sku: null,
  barcode: v.code,
  stock: 0,
  price: money(v.price) ?? 0,
  compareAtPrice: null,
  costPrice: money(v.costPrice),
});

/** The variant just made with this code, as the scan screens show it. */
async function rowFor(token: string, code: string): Promise<AdminVariantRow> {
  const row = await api.lookupCode(token, code, await getLocale());
  if (!row) throw Object.assign(new Error("not found"), { status: 404, code: "unknown_code" });
  return row;
}

/**
 * A scanned code no product has → a new product (hidden until the owner adds photos and publishes it)
 * with this code on its first size / color, stock 0 (the scan then adds the received pieces).
 */
export async function quickCreateProductAction(input: { name: string; categoryId: string } & QuickVariant): Promise<ScanResult<{ row: AdminVariantRow; productId: string }>> {
  try {
    const token = await requireSession();
    const name = input.name.trim().slice(0, 120);
    if (!name) return { ok: false, code: "name_required" };
    const learned = ARABIC.test(name) ? learnedFrom(await api.listTerms(token).catch(() => [])) : undefined;
    const p = await api.saveProduct(token, null, {
      name: ARABIC.test(name) ? { ar: name, fr: "", en: "", ...translateClothing(name, learned) } : { ar: name, fr: name, en: "" },
      categoryId: input.categoryId,
      brandId: null,
      isPublished: false,
      isNew: true,
      audience: "unisex",
      images: [],
      variants: [variantOf(input)],
    });
    revalidatePath("/products");
    return { ok: true, data: { row: await rowFor(token, input.code), productId: p.id } };
  } catch (e) {
    return fail(e);
  }
}

/** A scanned code → a new size / color of a product that already exists (its other sizes, photos and texts are kept). */
export async function addVariantFromScanAction(productId: string, v: QuickVariant): Promise<ScanResult<{ row: AdminVariantRow; productId: string }>> {
  try {
    const token = await requireSession();
    const p = await api.getProduct(token, productId);
    const nm = p.name as { ar?: string; fr?: string; en?: string };
    await api.saveProduct(token, p.id, {
      name: { ar: nm.ar || nm.fr || nm.en || "—", fr: nm.fr ?? "", en: nm.en ?? "" },
      description: p.description,
      categoryId: p.categoryId,
      brandId: p.brandId,
      isPublished: p.isPublished,
      isNew: p.isNew,
      audience: p.audience,
      sizeGuideId: p.sizeGuideId,
      images: p.images.map((i) => i.url),
      imageColors: p.images.map((i) => i.color),
      variants: [
        ...p.variants.map((x) => ({ id: x.id, size: x.size, color: x.color, colorHex: x.colorHex, sku: x.sku, stock: x.stock, price: x.price, compareAtPrice: x.compareAtPrice, costPrice: x.costPrice })),
        variantOf(v),
      ],
    });
    revalidatePath("/products");
    revalidatePath(`/products/${p.id}`);
    return { ok: true, data: { row: await rowFor(token, v.code), productId: p.id } };
  } catch (e) {
    return fail(e);
  }
}
