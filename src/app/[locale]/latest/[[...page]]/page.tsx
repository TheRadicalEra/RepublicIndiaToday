import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategories, getLatest } from "@/lib/queries";
import { alternates } from "@/lib/seo";
import type { Lang } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { ListCard } from "@/components/NewsCard";
import { Pager, parsePage } from "@/components/Pager";

export const revalidate = 86400;
const PER_PAGE = 20;
type P = PageProps<"/[locale]/latest/[[...page]]">;

export function generateStaticParams() {
  return [{ page: [] as string[] }];
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, page } = await params;
  const t = await getTranslations({ locale, namespace: "news" });
  const n = parsePage(page) ?? 1;
  return { title: t("latest"), alternates: alternates(n > 1 ? `/latest/${n}` : "/latest", locale) };
}

export default async function LatestPage({ params }: P) {
  const { locale: l, page: seg } = await params;
  const locale = l as Lang;
  setRequestLocale(locale);
  const page = parsePage(seg);
  if (!page) notFound();
  const [t, categories, items] = await Promise.all([
    getTranslations(), getCategories(),
    getLatest({ limit: PER_PAGE + 1, offset: (page - 1) * PER_PAGE }),
  ]);
  const byId = new Map(categories.map((c) => [c.id, c]));
  const hasMore = items.length > PER_PAGE;
  return (
    <PublicShell locale={locale}>
      <h1 className="font-head mb-4 text-2xl font-bold text-ink">⚡ {t("news.latest")}</h1>
      {items.length === 0 && <p className="rounded-2xl border border-line bg-surface p-8 text-center text-muted">{t("news.noArticles")}</p>}
      <div className="space-y-3">
        {items.slice(0, PER_PAGE).map((a, i) => (
          <ListCard key={a.id} article={a} locale={locale} priority={i < 2}
            category={a.category_id ? byId.get(a.category_id) : null} shareLabel={t("news.shareOn")} />
        ))}
      </div>
      <Pager base="/latest" page={page} hasMore={hasMore}
        labels={{ newer: t("news.newer"), older: t("news.older"), page: t("news.page", { page }) }} />
    </PublicShell>
  );
}
