import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, permanentRedirect } from "@/i18n/navigation";
import { getArticle, getCategories, getRelated } from "@/lib/queries";
import { articleHref, categoryName, formatDate, imageUrl } from "@/lib/format";
import { sanitizeArticleHtml, stripHtml } from "@/lib/sanitize";
import { jsonLd, singleLanguageAlternates } from "@/lib/seo";
import { absoluteUrl } from "@/lib/urls";
import { DEFAULT_SHARE_IMAGE, SITE_NAME, SITE_URL, TWITTER_HANDLE } from "@/lib/env";
import { PublicShell, SectionTitle } from "@/components/PublicShell";
import { GridCard } from "@/components/NewsCard";
import { ShareButtons } from "@/components/ShareButtons";
import { TranslateWidget } from "@/components/TranslateWidget";
import { AdBanners } from "@/components/AdBanners";
import { ClockIcon, UserIcon } from "@/components/Icons";

export const revalidate = 86400;
type P = PageProps<"/[locale]/news/[id]/[[...slug]]">;

export function generateStaticParams() {
  return []; // rendered on first request, then cached (ISR)
}

function parseId(id: string) {
  return /^\d{1,12}$/.test(id) ? Number(id) : null;
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const n = parseId(id);
  const a = n ? await getArticle(n) : null;
  if (!a) return {};
  const description = (a.summary || stripHtml(a.body)).slice(0, 160);
  const img = imageUrl(a.cover_image_path);
  const href = articleHref(a);
  return {
    title: a.title,
    description,
    alternates: singleLanguageAlternates(href, a.language),
    authors: a.author_name ? [{ name: a.author_name }] : undefined,
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      locale: a.language === "gu" ? "gu_IN" : "en_IN",
      title: a.title,
      description,
      url: absoluteUrl(href, a.language),
      publishedTime: a.published_at ?? undefined,
      modifiedTime: a.updated_at,
      authors: a.author_name ? [a.author_name] : undefined,
      images: [img ? { url: img, width: 1200, height: 675, alt: a.title } : DEFAULT_SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", site: TWITTER_HANDLE, title: a.title, description, images: [img ?? DEFAULT_SHARE_IMAGE.url] },
  };
}

export default async function ArticlePage({ params }: P) {
  const { locale: l, id, slug } = await params;
  const locale = l as Lang;
  setRequestLocale(locale);
  const n = parseId(id);
  const article = n ? await getArticle(n) : null;
  if (!article) notFound();

  if (slug?.length) permanentRedirect({ href: articleHref(article), locale });

  const [t, categories, related] = await Promise.all([
    getTranslations(), getCategories(), getRelated(article, 6),
  ]);
  const category = categories.find((c) => c.id === article.category_id) ?? null;
  const cover = imageUrl(article.cover_image_path);
  const authorPhoto = imageUrl(article.author_photo_path);
  const url = absoluteUrl(articleHref(article), locale);
  const html = sanitizeArticleHtml(article.body);

  const ld = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title.slice(0, 110),
    description: article.summary || undefined,
    inLanguage: article.language === "gu" ? "gu-IN" : "en-IN",
    datePublished: article.published_at,
    dateModified: article.updated_at,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: cover ? [cover] : undefined,
    articleSection: category ? categoryName(category, locale) : undefined,
    author: article.author_name ? [{ "@type": "Person", name: article.author_name, ...(authorPhoto ? { image: authorPhoto } : {}) }] : undefined,
    publisher: {
      "@type": "NewsMediaOrganization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/icons/icon-512.png` },
    },
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("nav.home"), item: absoluteUrl("/", locale) },
      ...(category
        ? [{ "@type": "ListItem", position: 2, name: categoryName(category, locale), item: absoluteUrl(`/category/${category.slug}`, locale) }]
        : []),
    ],
  };

  return (
    <PublicShell locale={locale} railExclude={[article.id, ...related.map((r) => r.id)]}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(crumbs)} />
      <article className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-sm text-muted">
          <Link href="/" className="hover:text-brand">{t("nav.home")}</Link>
          {category && (
            <>
              <span aria-hidden>/</span>
              <Link href={`/category/${category.slug}`} className="font-semibold text-accent hover:underline">
                {categoryName(category, locale)}
              </Link>
            </>
          )}
        </nav>

        <h1 className="font-head text-[1.6rem] leading-snug font-bold text-ink sm:text-[2rem]">{article.title}</h1>
        {article.summary && <p className="mt-3 text-lg leading-relaxed text-muted">{article.summary}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-3 text-sm text-muted">
          {article.author_name && (
            <span className="inline-flex items-center gap-2">
              {authorPhoto ? (
                <Image src={authorPhoto} alt={article.author_name} width={32} height={32}
                  className="h-8 w-8 rounded-full border border-line object-cover" />
              ) : (
                <UserIcon className="h-4 w-4" />
              )}
              {t("news.by", { name: article.author_name })}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon className="h-4 w-4" />
            <time dateTime={article.published_at ?? undefined}>{formatDate(article.published_at, locale)}</time>
          </span>
          <span className="ml-auto"><TranslateWidget label={t("news.translate")} /></span>
        </div>

        {cover && (
          <figure className="-mx-4 mt-4 overflow-hidden bg-surface-2 sm:mx-0 sm:rounded-xl">
            <Image src={cover} alt={article.title} width={1200} height={675} priority
              sizes="(min-width:1280px) 700px, (min-width:1024px) 60vw, 100vw"
              className="mx-auto h-auto max-h-[80vh] w-full object-contain" />
          </figure>
        )}

        <div className="prose-news mt-5" dangerouslySetInnerHTML={{ __html: html }} />

        <AdBanners locale={locale} className="mt-6" />

        <div className="mt-8 border-t border-line pt-4">
          <p className="mb-2 text-sm font-semibold text-muted">{t("news.shareOn")}</p>
          <ShareButtons url={url} title={article.title} labels={{
            shareOn: t("news.shareOn"), share: t("news.share"), copyLink: t("news.copyLink"), copied: t("news.copied"),
          }} />
        </div>
      </article>

      {related.length > 0 && (
        <section className="mt-6">
          <SectionTitle>{t("news.related")}</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => (
              <GridCard key={a.id} article={a} locale={locale}
                category={categories.find((c) => c.id === a.category_id) ?? null} />
            ))}
          </div>
        </section>
      )}
    </PublicShell>
  );
}
