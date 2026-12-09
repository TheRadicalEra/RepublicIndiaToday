import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategories, getCategoryBySlug, getLatest } from "@/lib/queries";
import { categoryName } from "@/lib/format";
import { alternates } from "@/lib/seo";
import type { Lang } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { HeroCard, ListCard } from "@/components/NewsCard";
import { Pager, parsePage } from "@/components/Pager";

export const revalidate = 86400;
const PER_PAGE = 20;

type P = PageProps<"/[locale]/category/[slug]/[[...page]]">;

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug, page: [] as string[] }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug, page } = await params;
  const c = await getCategoryBySlug(slug);
  if (!c) return {};
  const t = await getTranslations({ locale, namespace: "site" });
  const n = parsePage(page) ?? 1;
  return {
    title: categoryName(c, locale) + (n > 1 ? ` – ${n}` : ""),
    description: `${categoryName(c, locale)} – ${t("description")}`,
    alternates: alternates(`/category/${c.slug}${n > 1 ? `/${n}` : ""}`, locale),
  };
}

export default async function CategoryPage({ params }: P) {
  const { locale: l, slug, page: pageSeg } = await params;
  const locale = l as Lang;
  setRequestLocale(locale);
  const page = parsePage(pageSeg);
  const category = await getCategoryBySlug(slug);
  if (!category || !page) notFound();

  const [t, items] = await Promise.all([
    getTranslations(),
    getLatest({ limit: PER_PAGE + 1, offset: (page - 1) * PER_PAGE, categoryId: category.id }),
  ]);
  const hasMore = items.length > PER_PAGE;
  const list = items.slice(0, PER_PAGE);
  const [first, ...rest] = page === 1 ? list : [undefined, ...list];

  return (
    <PublicShell locale={locale}>
      <header className="mb-4 flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-2xl" aria-hidden>{category.icon}</span>
        <h1 className="font-head text-2xl font-bold text-ink">{categoryName(category, locale)}</h1>
      </header>
      {list.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-8 text-center text-muted">{t("news.noArticles")}</p>
      ) : (
        <div className="space-y-3">
          {first && <HeroCard article={first} locale={locale} category={category} priority shareLabel={t("news.shareOn")} />}
          {rest.map((a) => a && (
            <ListCard key={a.id} article={a} locale={locale} category={category} shareLabel={t("news.shareOn")} />
          ))}
        </div>
      )}
      <Pager base={`/category/${category.slug}`} page={page} hasMore={hasMore}
        labels={{ newer: t("news.newer"), older: t("news.older"), page: t("news.page", { page }) }} />
    </PublicShell>
  );
}
