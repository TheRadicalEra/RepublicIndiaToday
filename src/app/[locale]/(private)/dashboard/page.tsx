import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireWriter } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, imageUrl } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { ArticleRowActions } from "@/components/ArticleRowActions";

export default async function Dashboard({ params }: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const profile = await requireWriter();
  const t = await getTranslations("dashboard");
  const supabase = await createClient();
  const { data: articles } = await supabase
    .from("articles")
    .select("id,title,slug,status,language,cover_image_path,is_featured,is_breaking,updated_at")
    .eq("author_id", profile.id)
    .order("updated_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-head text-2xl font-bold text-ink">{t("title")}</h1>
        <Link href="/dashboard/new" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-on-fill hover:bg-brand-strong">+ {t("new")}</Link>
      </div>
      {!articles?.length ? (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-muted">{t("empty")}</p>
      ) : (
        <ul className="space-y-3">
          {articles.map((a) => {
            const img = imageUrl(a.cover_image_path);
            return (
              <li key={a.id} className="flex gap-3 rounded-2xl border border-line bg-surface p-3 shadow-sm">
                <div className="relative hidden aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:block">
                  {img && <Image src={img} alt="" fill sizes="112px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="font-head line-clamp-2 font-bold text-ink">{a.title}</p>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <StatusBadge tone={a.status}>{t(a.status)}</StatusBadge>
                    {a.is_featured && <StatusBadge tone="featured">{t("featured")}</StatusBadge>}
                    {a.is_breaking && <StatusBadge tone="breaking">{t("breaking")}</StatusBadge>}
                    <span>{t("updatedAt", { date: formatDate(a.updated_at, locale) })}</span>
                  </div>
                  <ArticleRowActions a={a} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
