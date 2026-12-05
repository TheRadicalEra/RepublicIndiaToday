import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireWriter, isAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/queries";
import { ArticleForm } from "@/components/ArticleForm";

export default async function NewArticle({ params }: PageProps<"/[locale]/dashboard/new">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const profile = await requireWriter();
  const [t, categories] = await Promise.all([getTranslations("dashboard"), getCategories()]);
  return (
    <div className="space-y-4">
      <h1 className="font-head text-2xl font-bold text-ink">{t("new")}</h1>
      <ArticleForm categories={categories} admin={isAdmin(profile)} />
    </div>
  );
}
