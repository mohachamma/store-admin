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
