import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getSetting } from "@/lib/queries";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { alternates } from "@/lib/seo";
import type { Lang } from "@/lib/types";
import { PublicShell } from "@/components/PublicShell";

export const revalidate = 86400;
const PAGES = ["about", "contact"] as const;
type PageContent = { title_gu: string; title_en: string; body_gu: string; body_en: string };
type P = PageProps<"/[locale]/p/[key]">;

export function generateStaticParams() {
  return PAGES.map((key) => ({ key }));
}

async function load(key: string) {
  if (!(PAGES as readonly string[]).includes(key)) return null;
  return getSetting<PageContent>(`page_${key}`);
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, key } = await params;
  const page = await load(key);
  if (!page) return {};
  return { title: locale === "en" ? page.title_en : page.title_gu, alternates: alternates(`/p/${key}`, locale) };
}

export default async function StaticPage({ params }: P) {
  const { locale, key } = await params;
  setRequestLocale(locale);
  const page = await load(key);
  if (!page) notFound();
  const title = locale === "en" ? page.title_en : page.title_gu;
  const body = locale === "en" ? page.body_en : page.body_gu;
  return (
    <PublicShell locale={locale as Lang}>
      <article className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-8">
        <h1 className="font-head mb-4 text-2xl font-bold text-ink">{title}</h1>
        <div className="prose-news" dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(body) }} />
      </article>
    </PublicShell>
  );
}
