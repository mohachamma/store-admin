"use client";

import { useActionState } from "react";
import { ConfirmSubmit } from "@/components/form/ConfirmSubmit";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { deleteCustomerAction } from "./actions";

export function DeleteCustomer({ id, label, confirm }: { id: string; label: string; confirm: string }) {
  const [state, action, pending] = useActionState(() => deleteCustomerAction(id), null);
  return (
    <form action={action} className="space-y-2">
      {state?.error ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{state.error}</p> : null}
      <ConfirmSubmit message={confirm} disabled={pending} className={cn(buttonVariants({ size: "sm", variant: "outline" }), "border-destructive/50 text-destructive")}>{label}</ConfirmSubmit>
    </form>
  );
}
