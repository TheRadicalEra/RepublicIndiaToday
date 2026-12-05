import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategories } from "@/lib/queries";
import { deleteCategory } from "@/lib/actions/admin";
import { CategoryForm } from "@/components/AdminForms";
import { SubmitButton } from "@/components/ui";

export default async function AdminCategories({ params }: PageProps<"/[locale]/admin/categories">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, categories] = await Promise.all([getTranslations("admin"), getCategories()]);
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-brand/30 bg-brand-soft p-4"><CategoryForm /></div>
      {categories.map((c) => (
        <div key={c.id} className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
          <CategoryForm c={c} />
          <form action={deleteCategory} className="mt-2 text-right">
            <input type="hidden" name="id" value={c.id} />
            <SubmitButton variant="ghost" confirm={t("confirmDeleteCategory")} className="!py-1 !text-xs !text-danger">{t("delete")}</SubmitButton>
          </form>
        </div>
      ))}
    </div>
  );
}
