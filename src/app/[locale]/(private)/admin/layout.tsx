import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const t = await getTranslations("admin");
  return (
    <div>
      <h1 className="font-head mb-3 text-2xl font-bold text-ink">{t("title")}</h1>
      <AdminNav items={[
        { href: "/admin", label: t("registrations") },
        { href: "/admin/reporters", label: t("reporters") },
        { href: "/admin/id-cards", label: t("idCards") },
        { href: "/admin/articles", label: t("articles") },
        { href: "/admin/categories", label: t("categories") },
        { href: "/admin/settings", label: t("settings") },
      ]} />
      {children}
    </div>
  );
}
