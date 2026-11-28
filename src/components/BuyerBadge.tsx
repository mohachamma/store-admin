import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import type { BuyerRisk } from "@/lib/api/types";

const VARIANT: Record<BuyerRisk, "success" | "warning" | "danger"> = { loyal: "success", watch: "warning", high: "danger" };

/** What this buyer did on his other orders: loyal / one parcel came back / two or more came back. */
export async function BuyerBadge({ risk }: { risk: BuyerRisk | null }) {
  if (!risk) return null;
  const t = await getTranslations("buyer");
  return <Badge variant={VARIANT[risk]}>{t(`badge.${risk}`)}</Badge>;
}
