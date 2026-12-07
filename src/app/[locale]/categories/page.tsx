import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCategories } from "@/lib/queries";
import { categoryName } from "@/lib/format";
import { alternates } from "@/lib/seo";
import type { Lang } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";

export const revalidate = 86400;
type P = PageProps<"/[locale]/categories">;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return { title: t("categories"), alternates: alternates("/categories", locale) };
}

export default async function CategoriesPage({ params }: P) {
  const { locale: l } = await params;
  const locale = l as Lang;
  setRequestLocale(locale);
  const [t, categories] = await Promise.all([getTranslations(), getCategories()]);
  const tiles = [{ href: "/latest", icon: "⚡", label: t("nav.latest") },
    ...categories.map((c) => ({ href: `/category/${c.slug}`, icon: c.icon, label: categoryName(c, locale) }))];
  return (
    <PublicShell locale={locale}>
      <h1 className="font-head mb-4 text-2xl font-bold text-ink">{t("nav.categories")}</h1>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((x) => (
          <li key={x.href}>
            <Link href={x.href} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 font-semibold text-ink shadow-sm transition hover:border-brand hover:text-brand">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-xl" aria-hidden>{x.icon}</span>
              {x.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3 text-sm lg:hidden">
        <Link href="/p/about" className="text-muted underline">{t("nav.about")}</Link>
        <Link href="/p/contact" className="text-muted underline">{t("nav.contact")}</Link>
        <Link href="/register" className="text-muted underline">{t("nav.becomeReporter")}</Link>
      </div>
    </PublicShell>
  );
}
