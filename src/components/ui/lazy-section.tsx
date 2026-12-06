import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * A dashboard section that is closed until tapped AND loads nothing while closed.
 * Opening it navigates to `?open=<id>`; only then is `children` rendered, so its data is fetched
 * (API + database) only for sections the owner actually looks at. Pass `children` as an element
 * of an async server component — React does not run it until it is rendered.
 */
export function LazySection({ id, basePath, open, title, hint, children, className }: { id: string; basePath: string; open: string | undefined; title: string; hint?: string; children: React.ReactNode; className?: string }) {
  const isOpen = open === id;
  const join = basePath.includes("?") ? "&" : "?";
  return (
    <section className={cn("rounded-[var(--radius-card)] border border-border/60 bg-card shadow-[var(--shadow-card)] backdrop-blur-xl", className)}>
      <Link href={isOpen ? basePath : `${basePath}${join}open=${id}`} scroll={false} aria-expanded={isOpen} className="flex items-center gap-3 px-5 py-4">
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-medium">{title}</span>
          {hint && !isOpen ? <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span> : null}
        </span>
        <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition", isOpen && "rotate-180")} />
      </Link>
      {isOpen ? (
        <div className="space-y-4 border-t border-border/60 px-5 py-4">
          {hint ? <p className="max-w-xl text-sm text-muted-foreground">{hint}</p> : null}
          {children}
        </div>
      ) : null}
    </section>
  );
}

/** Reads `?open=` from page search params. */
export const openSection = (sp: { open?: string }) => sp.open;
