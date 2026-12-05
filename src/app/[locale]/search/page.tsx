import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategories, searchArticles } from "@/lib/queries";
import type { Lang } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";
import { ListCard } from "@/components/NewsCard";
import { SearchIcon } from "@/components/Icons";

type P = PageProps<"/[locale]/search">;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "search" });
  return { title: t("title"), robots: { index: false, follow: true } };
}

export default async function SearchPage({ params, searchParams }: P) {
  const { locale: l } = await params;
  const locale = l as Lang;
  setRequestLocale(locale);
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, 100);
  const [t, categories, results] = await Promise.all([getTranslations(), getCategories(), searchArticles(q)]);
  const byId = new Map(categories.map((c) => [c.id, c]));

  return (
    <PublicShell locale={locale}>
      <h1 className="font-head mb-3 text-2xl font-bold text-ink">{t("search.title")}</h1>
      <form role="search" className="mb-5">
        <label className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 shadow-sm focus-within:border-brand">
          <SearchIcon className="h-5 w-5 text-muted" />
          <span className="sr-only">{t("search.title")}</span>
          <input name="q" type="search" defaultValue={q} autoFocus={!q} enterKeyHint="search"
            placeholder={t("search.placeholder")} className="w-full bg-transparent text-base text-ink outline-none placeholder:text-muted" />
        </label>
        {!q && <p className="mt-2 text-sm text-muted">{t("search.hint")}</p>}
      </form>
      {q && (
        <>
          <p className="mb-3 text-sm font-semibold text-muted">{t("search.results", { q })}</p>
          {results.length === 0 ? (
            <p className="rounded-2xl border border-line bg-surface p-8 text-center text-muted">{t("search.empty", { q })}</p>
          ) : (
            <div className="space-y-3">
              {results.map((a) => (
                <ListCard key={a.id} article={a} locale={locale}
                  category={a.category_id ? byId.get(a.category_id) : null} shareLabel={t("news.shareOn")} />
              ))}
            </div>
          )}
        </>
      )}
    </PublicShell>
  );
}
