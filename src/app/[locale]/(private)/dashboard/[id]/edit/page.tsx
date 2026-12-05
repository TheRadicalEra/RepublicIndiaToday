import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireWriter, isAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { Article } from "@/lib/types";
import { ArticleForm } from "@/components/ArticleForm";
import { Notice } from "@/components/ui";

export default async function EditArticle({ params, searchParams }: PageProps<"/[locale]/dashboard/[id]/edit">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const profile = await requireWriter();
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) notFound();

  const supabase = await createClient();
  const { data: article } = await supabase.from("articles").select("*").eq("id", n).maybeSingle();
  if (!article) notFound();

  const [t, categories] = await Promise.all([getTranslations("dashboard"), getCategories()]);
  const saved = (await searchParams).saved === "1";
  return (
    <div className="space-y-4">
      <h1 className="font-head text-2xl font-bold text-ink">{t("edit")}</h1>
      {saved && <Notice tone="ok">{t("saved")}</Notice>}
      <ArticleForm article={article as Article} categories={categories} admin={isAdmin(profile)} />
    </div>
  );
}
