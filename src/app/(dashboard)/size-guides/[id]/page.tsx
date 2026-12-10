import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { api } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { GuideEditor } from "../GuideEditor";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const t = await getTranslations("sizeGuides");
  return { title: (await params).id === "new" ? t("newTitle") : t("editTitle") };
}

/** `/size-guides/new` creates a guide; `/size-guides/<id>` edits one. */
export default async function SizeGuidePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id === "new") return <GuideEditor />;
  const token = await requireSession();
  const guide = (await api.listSizeGuides(token)).find((g) => g.id === id);
  if (!guide) notFound();
  return <GuideEditor guide={guide} />;
}
