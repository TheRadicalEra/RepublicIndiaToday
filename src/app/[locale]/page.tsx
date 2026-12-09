import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { getBreaking, getCategories, getFeatured, getLatest } from "@/lib/queries";
import { categoryName } from "@/lib/format";
import type { Category, Lang } from "@/lib/types";
import { PublicShell, SectionTitle } from "@/components/PublicShell";
import { Ticker } from "@/components/Ticker";
import { AdBanners } from "@/components/AdBanners";
import { GridCard, HeroCard, ListCard } from "@/components/NewsCard";
import { alternates } from "@/lib/seo";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternates("/", locale) };
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale: l } = await params;
  const locale = l as Lang;
  setRequestLocale(locale);

  const [t, categories, breaking, featured] = await Promise.all([
    getTranslations(), getCategories(), getBreaking(), getFeatured(4),
  ]);
  const featuredIds = featured.map((a) => a.id);
  const latest = await getLatest({ limit: 12, excludeIds: featuredIds });
  const shownIds = [...featuredIds, ...latest.map((a) => a.id)];
  const sections = (
    await Promise.all(
      categories.map(async (c) => ({ c, items: await getLatest({ limit: 3, categoryId: c.id, excludeIds: shownIds }) })),
    )
  ).filter((s) => s.items.length > 0);

  const catById = new Map<number, Category>(categories.map((c) => [c.id, c]));
  const cat = (id: number | null) => (id ? catById.get(id) ?? null : null);
  const [hero, ...moreFeatured] = featured;
  const share = t("news.shareOn");

  return (
    <PublicShell locale={locale} railExclude={featuredIds}>
      <h1 className="sr-only">{t("site.name")} – {t("site.tagline")}</h1>
      <div className="space-y-5">
        <Ticker items={breaking} label={t("news.breaking")} />
        <AdBanners locale={locale} />

        {!hero && <p className="rounded-2xl border border-line bg-surface p-8 text-center text-muted">{t("news.noArticles")}</p>}

        {hero && (
          <section aria-label={t("news.featured")} className="space-y-3">
            <HeroCard article={hero} locale={locale} category={cat(hero.category_id)} priority shareLabel={share} />
            {moreFeatured.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-3">
                {moreFeatured.map((a) => <GridCard key={a.id} article={a} locale={locale} category={cat(a.category_id)} />)}
              </div>
            )}
          </section>
        )}

        {latest.length > 0 && (
          <section>
            <SectionTitle action={<Link href="/latest" className="text-sm font-semibold text-brand hover:underline">{t("news.viewAll")} →</Link>}>
              {t("news.latest")}
            </SectionTitle>
            <div className="space-y-3">
              {latest.map((a, i) => (
                <ListCard key={a.id} article={a} locale={locale} category={cat(a.category_id)} priority={!hero && i < 2} shareLabel={share} />
              ))}
            </div>
          </section>
        )}

        {sections.map(({ c, items }) => (
          <section key={c.id}>
            <SectionTitle action={<Link href={`/category/${c.slug}`} className="text-sm font-semibold text-brand hover:underline">{t("news.viewAll")} →</Link>}>
              <span aria-hidden>{c.icon}</span> {categoryName(c, locale)}
            </SectionTitle>
            <div className="no-scrollbar -mx-3 flex snap-x gap-3 overflow-x-auto px-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
              {items.map((a) => (
                <div key={a.id} className="w-[78%] shrink-0 snap-start sm:w-auto">
                  <GridCard article={a} locale={locale} category={c} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PublicShell>
  );
}
