"use client";

/** Date field that opens the chosen day as soon as it changes. */
export function DayPicker({ date, max, q, label }: { date: string; max: string; q: string; label: string }) {
  return (
    <form method="get" className="min-w-0 flex-1">
      <input
        type="date"
        name="date"
        defaultValue={date}
        max={max}
        dir="ltr"
        aria-label={label}
        onChange={(e) => e.currentTarget.value && e.currentTarget.form?.requestSubmit()}
        className="h-9 w-full rounded-full border border-border bg-transparent px-3 text-xs"
      />
      {q ? <input type="hidden" name="q" value={q} /> : null}
    </form>
  );
}
