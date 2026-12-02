import Link from "next/link";
import { brand } from "@/config/brand";
import { getPublicBrand } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The store's name (or logo) + gold "ADMIN" pill: same identity as the storefront, clearly the dashboard. */
export async function AdminLogo({ className }: { className?: string }) {
  const store = await getPublicBrand();
  return (
    <Link href="/" dir="ltr" className={cn("inline-flex items-center gap-2", className)} aria-label={`${store.name} ${brand.adminTag}`}>
      {store.logoUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- one small logo chosen by the owner */}
          <img src={store.logoUrl} alt="" className="h-7 w-auto max-w-[44px] object-contain" />
          <span className="font-display text-base font-semibold uppercase leading-none tracking-[0.16em]">{store.name}</span>
        </>
      ) : (
        <span className="font-display text-xl font-semibold uppercase leading-none tracking-[0.2em]">{store.name}</span>
      )}
      <span className="rounded-full border border-gold/60 bg-gold-soft px-2 py-0.5 text-[9px] font-bold tracking-[0.18em] text-gold">{brand.adminTag}</span>
    </Link>
  );
}
