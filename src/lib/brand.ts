import { brand as fallback } from "@/config/brand";
import { usingMock } from "@/lib/api";

export type StoreBrand = { name: string; logoUrl: string | null; iconUrl: string | null };

/**
 * The store's name and logo as the owner set them in Settings. Read from the public site endpoint, so it also works on the login page
 * (before anyone is signed in). Never throws: the built-in name is the fallback.
 */
export async function getPublicBrand(): Promise<StoreBrand> {
  const base = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
  if (usingMock || !base) return { name: fallback.name, logoUrl: null, iconUrl: null };
  try {
    const res = await fetch(`${base}/catalog/site?locale=fr`, { next: { revalidate: 60 } });
    if (!res.ok) return { name: fallback.name, logoUrl: null, iconUrl: null };
    const body = (await res.json()) as { brand?: StoreBrand };
    return body.brand ?? { name: fallback.name, logoUrl: null, iconUrl: null };
  } catch {
    return { name: fallback.name, logoUrl: null, iconUrl: null };
  }
}

/** Two letters for the small round mark of the sidebar. */
export const monogramOf = (name: string) => name.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || fallback.monogram;
