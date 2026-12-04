import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A section that is closed until tapped, so long dashboard screens stay short.
 * Native <details>: works in server components, no JavaScript, keeps form values while closed.
 */
export function Collapsible({ title, hint, badge, defaultOpen = false, className, children }: { title: string; hint?: string; badge?: React.ReactNode; defaultOpen?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <details open={defaultOpen} className={cn("group rounded-[var(--radius-card)] border border-border/60 bg-card shadow-[var(--shadow-card)] backdrop-blur-xl", className)}>
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="font-display text-lg font-medium">{title}</span>
            {badge}
          </span>
          {hint ? <span className="mt-0.5 block text-xs text-muted-foreground group-open:hidden">{hint}</span> : null}
        </span>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" />
      </summary>
      <div className="space-y-4 border-t border-border/60 px-5 py-4">
        {hint ? <p className="hidden max-w-xl text-sm text-muted-foreground group-open:block">{hint}</p> : null}
        {children}
      </div>
    </details>
  );
}
